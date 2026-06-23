import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';
import { buildSantanderBillId } from './pixEmv.js';
import { buildBankSlipIds } from './bankSlipIds.js';
import { safeSantanderAddressText, SANTANDER_PAYER_ADDRESS_LIMITS } from './addressText.js';
import { clampDueDateToIssueDate } from '../parcelaChargeAdjust.js';

function formatDateYmd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export type CreateSantanderBoletoInput = {
  valor: number;
  descricao: string;
  studentName: string;
  studentEmail: string;
  cpf?: string;
  dataVencimento?: string | null;
  enrollmentId?: string | null;
  parcelaNumero: number;
  studentId: string;
  zipCode?: string;
  streetName?: string;
  streetNumber?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
};

export type CreateSantanderBoletoResult = {
  txid: string;
  digitableLine: string;
  barcode: string;
  pdfUrl: string | null;
  expiresAt: string | null;
  raw: Record<string, unknown>;
};

async function fetchBillPdf(
  config: SantanderConfig,
  token: string,
  billId: string,
  payerDocumentNumber: string
): Promise<Record<string, unknown>> {
  const path = `/collection_bill_management/v2/bills/${encodeURIComponent(billId)}/bank_slips`;
  const url = `${config.baseUrl}${path}`;
  const res = await santanderHttpsRequest({
    method: 'POST',
    url,
    headers: santanderJsonHeaders(config, token),
    body: JSON.stringify({ payerDocumentNumber: payerDocumentNumber.replace(/\D/g, '').slice(0, 14) }),
    tls: config.tls,
  });
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`Boleto Santander (PDF): resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 200)}`);
  }
  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }
  return parsed;
}

function extractBoletoFields(parsed: Record<string, unknown>): {
  digitableLine: string;
  barcode: string;
  pdfUrl: string | null;
} {
  const bs = (parsed.bankslipData || parsed.bankSlipData) as Record<string, unknown> | undefined;
  const digitableLine = String(parsed.digitableLine || bs?.digitableLine || '').trim();
  const barcode = String(parsed.barcode || parsed.barCode || bs?.barCode || bs?.barcode || '').trim();
  const pdfBase64 = String(parsed.pdfBase64 || parsed.pdf || bs?.pdfBase64 || '').trim();
  const pdfUrl = pdfBase64 ? `data:application/pdf;base64,${pdfBase64}` : null;
  return { digitableLine, barcode, pdfUrl };
}

/**
 * Boleto via Hub de Cobrança Santander.
 * POST /collection_bill_management/v2/workspaces/{workspaceId}/bank_slips
 * (sem chave PIX no body — fica como boleto puro; com chave PIX vira boleto híbrido).
 */
export async function createSantanderBoleto(
  config: SantanderConfig,
  input: CreateSantanderBoletoInput,
  options: { hybridWithPix?: boolean } = {}
): Promise<CreateSantanderBoletoResult> {
  if (!config.workspaceId || !config.covenantCode) {
    throw new Error(
      'Configure SANTANDER_WORKSPACE_ID e SANTANDER_COVENANT_CODE no Vercel (Hub de Cobrança).'
    );
  }
  if (!config.beneficiaryName || !config.beneficiaryDocument) {
    throw new Error(
      'Configure SANTANDER_BENEFICIARY_NAME e SANTANDER_BENEFICIARY_DOCUMENT (CNPJ da escola) no Vercel.'
    );
  }

  const token = await getSantanderAccessToken(config);
  const ids = buildBankSlipIds(input.studentId, input.parcelaNumero);

  const today = new Date();
  const issueDate = formatDateYmd(today);
  const dueRaw =
    input.dataVencimento && /^\d{4}-\d{2}-\d{2}/.test(input.dataVencimento)
      ? input.dataVencimento.slice(0, 10)
      : formatDateYmd(new Date(today.getTime() + 7 * 86400000));
  const due = clampDueDateToIssueDate(dueRaw, issueDate);

  const cpf = (input.cpf || '').replace(/\D/g, '');
  const payerDoc = cpf.length >= 11 ? cpf.slice(0, 11) : '';
  if (!payerDoc) {
    throw new Error(
      'CPF do pagador é obrigatório para gerar boleto no Santander (produção). ' +
        'Cadastre o CPF do aluno antes de tentar novamente.'
    );
  }
  const limits = SANTANDER_PAYER_ADDRESS_LIMITS;
  const payerName = safeSantanderAddressText(input.studentName, 'Pagador', limits.name);
  const zip = (input.zipCode || '').replace(/\D/g, '').padStart(8, '0').slice(0, 8);
  const streetNum = safeSantanderAddressText(input.streetNumber, 'S/N', 6);
  const street = safeSantanderAddressText(input.streetName, 'Nao informado', limits.address - streetNum.length - 2);
  const fullAddress = safeSantanderAddressText(
    input.streetName ? `${street}, ${streetNum}` : street,
    'Nao informado',
    limits.address
  );

  const body: Record<string, unknown> = {
    environment: config.billingEnvironment,
    nsuCode: ids.nsuCode,
    nsuDate: formatDateYmd(today),
    covenantCode: config.covenantCode,
    bankNumber: ids.bankNumber,
    clientNumber: ids.clientNumber,
    dueDate: due,
    issueDate,
    participantCode: ids.participantCode,
    nominalValue: input.valor.toFixed(2),
    payer: {
      name: payerName,
      documentType: 'CPF',
      documentNumber: payerDoc,
      address: fullAddress,
      neighborhood: safeSantanderAddressText(input.neighborhood, 'Centro', limits.neighborhood, {
        alphanumericOnly: true,
      }),
      city: safeSantanderAddressText(input.city, 'Sao Paulo', limits.city),
      state: safeSantanderAddressText(input.state, 'SP', limits.state).toUpperCase(),
      zipCode: `${zip.slice(0, 5)}-${zip.slice(5, 8)}`,
    },
    beneficiary: {
      name: config.beneficiaryName.slice(0, 40),
      documentType: 'CNPJ',
      documentNumber: config.beneficiaryDocument.replace(/\D/g, '').slice(0, 14),
    },
    documentKind: 'DUPLICATA_MERCANTIL',
    paymentType: 'REGISTRO',
    protestType: 'SEM_PROTESTO',
    writeOffQuantityDays: '30',
    messages: [input.descricao.slice(0, 80)],
  };

  if (options.hybridWithPix && config.pixKey) {
    body.key = {
      type: /\D/.test(config.pixKey) ? 'EVP' : config.pixKey.length === 11 ? 'CPF' : 'CNPJ',
      dictKey: config.pixKey,
    };
  }

  const path = `${config.collectionBankSlipsPath}/${encodeURIComponent(config.workspaceId)}/bank_slips`;
  const url = `${config.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;

  const res = await santanderHttpsRequest({
    method: 'POST',
    url,
    headers: santanderJsonHeaders(config, token),
    body: JSON.stringify(body),
    tls: config.tls,
  });

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`Boleto Santander: resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }
  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  let { digitableLine, barcode, pdfUrl } = extractBoletoFields(parsed);
  let billPayload: Record<string, unknown> | null = null;

  if (!digitableLine || !pdfUrl) {
    const billId = buildSantanderBillId(parsed, config.covenantCode, ids.bankNumber);
    if (billId) {
      try {
        billPayload = await fetchBillPdf(config, token, billId, payerDoc);
        const fromBill = extractBoletoFields(billPayload);
        if (fromBill.digitableLine) digitableLine = fromBill.digitableLine;
        if (fromBill.barcode) barcode = fromBill.barcode;
        if (fromBill.pdfUrl) pdfUrl = fromBill.pdfUrl;
      } catch (e) {
        console.warn('[santander] fetchBillPdf:', e instanceof Error ? e.message : e);
      }
    }
  }

  if (!digitableLine && !barcode) {
    throw new Error('Boleto registrado mas sem linha digitável retornada pelo Santander.');
  }

  return {
    txid: ids.bankNumber,
    digitableLine,
    barcode,
    pdfUrl,
    expiresAt: `${due}T23:59:59.000Z`,
    raw: { register: parsed, billPdf: billPayload || undefined },
  };
}
