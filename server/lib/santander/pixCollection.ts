import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';
import { inferPixDictKeyType } from './pixKeyType.js';
import { buildPixTxid, type CreateSantanderPixInput, type CreateSantanderPixResult } from './pixCob.js';
import { buildSantanderBillId, extractPixEmvFromPayload, isPixEmvCopiaECola } from './pixEmv.js';

function formatDateYmd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function buildBankSlipIds(studentId: string, parcelaNumero: number): {
  nsuCode: string;
  bankNumber: string;
  clientNumber: string;
  participantCode: string;
} {
  const stamp = Date.now().toString().slice(-8);
  const sid = studentId.replace(/-/g, '').slice(0, 8);
  const sidDigits = sid.replace(/\D/g, '').padStart(8, '0').slice(0, 8);
  const clientNumberDigits = `${sidDigits}${String(parcelaNumero).padStart(2, '0')}`
    .replace(/\D/g, '')
    .slice(0, 15);
  return {
    nsuCode: `${stamp}${parcelaNumero}`.replace(/\D/g, '').slice(0, 20),
    bankNumber: `${parcelaNumero}${sid}${stamp}`.replace(/\D/g, '').slice(0, 13).padStart(13, '0'),
    clientNumber: clientNumberDigits.padStart(10, '0'),
    participantCode: `${stamp}${String(parcelaNumero).padStart(2, '0')}`.replace(/\D/g, '').slice(0, 25),
  };
}

function formatZipCodeBR(raw: string | null | undefined): string {
  const digits = (raw || '').replace(/\D/g, '');
  const padded = digits.length >= 8 ? digits.slice(0, 8) : '01001000';
  return `${padded.slice(0, 5)}-${padded.slice(5, 8)}`;
}

function safeAddressText(value: string | null | undefined, fallback: string, maxLen = 40): string {
  const v = (value || '').trim();
  return (v || fallback).slice(0, maxLen);
}

function normalizeDictKey(pixKey: string, pixType: string): string {
  const k = pixKey.trim();
  if (pixType === 'CPF' || pixType === 'CNPJ' || pixType === 'PHONE') {
    return k.replace(/\D/g, '');
  }
  return k;
}

async function fetchBillPixEmv(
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
    body: JSON.stringify({
      payerDocumentNumber: payerDocumentNumber.replace(/\D/g, '').slice(0, 14),
    }),
    tls: config.tls,
  });

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(res.body) as Record<string, unknown>;
  } catch {
    throw new Error(`PIX Santander (boleto/QR): resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  return parsed;
}

function extractQrImageBase64(parsed: Record<string, unknown>): string {
  const bs = (parsed.bankslipData || parsed.bankSlipData) as Record<string, unknown> | undefined;
  return String(
    parsed.qrCodeBase64 ||
      parsed.qr_code_base64 ||
      parsed.qrCodeImage ||
      bs?.qrCodeBase64 ||
      ''
  ).trim();
}

/**
 * PIX recebimento via Hub de Cobrança (produto "Pix - Geração de QR Code" / emissão de boletos).
 * POST /collection_bill_management/v2/workspaces/{workspaceId}/bank_slips
 * e, se necessário, POST /collection_bill_management/v2/bills/{billId}/bank_slips para EMV válido.
 */
export async function createSantanderPixCollection(
  config: SantanderConfig,
  input: CreateSantanderPixInput
): Promise<CreateSantanderPixResult> {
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

  const txid = buildPixTxid(input.studentId, input.parcelaNumero);
  const token = await getSantanderAccessToken(config);
  const ids = buildBankSlipIds(input.studentId, input.parcelaNumero);

  const today = new Date();
  const due =
    input.dataVencimento && /^\d{4}-\d{2}-\d{2}/.test(input.dataVencimento)
      ? input.dataVencimento.slice(0, 10)
      : formatDateYmd(new Date(today.getTime() + 7 * 86400000));

  const cpf = (input.cpf || '').replace(/\D/g, '');
  const payerDoc = cpf.length >= 11 ? cpf.slice(0, 11) : '';
  if (!payerDoc) {
    throw new Error(
      'CPF do pagador é obrigatório para gerar cobrança PIX no Santander (produção). ' +
        'Cadastre o CPF do aluno antes de tentar novamente.'
    );
  }
  const payerName = (input.studentName || 'Pagador').slice(0, 40);
  const pixType = inferPixDictKeyType(config.pixKey);
  const dictKey = normalizeDictKey(config.pixKey, pixType);

  const street = safeAddressText(input.streetName, 'Rua Sem Nome', 36);
  const streetNum = safeAddressText(input.streetNumber, 'S/N', 6);
  const fullAddress = safeAddressText(`${street}, ${streetNum}`, 'Rua Sem Nome, S/N', 40);
  const neighborhood = safeAddressText(input.neighborhood, 'Centro', 30);
  const city = safeAddressText(input.city, 'Sao Paulo', 30);
  const state = safeAddressText(input.state, 'SP', 2).toUpperCase();
  const zipCode = formatZipCodeBR(input.zipCode);

  const body: Record<string, unknown> = {
    environment: config.billingEnvironment,
    nsuCode: ids.nsuCode,
    nsuDate: formatDateYmd(today),
    covenantCode: config.covenantCode,
    bankNumber: ids.bankNumber,
    clientNumber: ids.clientNumber,
    dueDate: due,
    issueDate: formatDateYmd(today),
    participantCode: ids.participantCode,
    nominalValue: input.valor.toFixed(2),
    payer: {
      name: payerName,
      documentType: 'CPF',
      documentNumber: payerDoc,
      address: fullAddress,
      neighborhood,
      city,
      state,
      zipCode,
    },
    beneficiary: {
      name: config.beneficiaryName.slice(0, 40),
      documentType: 'CNPJ',
      documentNumber: config.beneficiaryDocument.replace(/\D/g, '').slice(0, 14),
    },
    documentKind: 'DUPLICATA_MERCANTIL',
    paymentType: 'REGISTRO',
    protestType: 'SEM_PROTESTO',
    key: {
      type: pixType,
      dictKey,
    },
    txId: txid,
    messages: [input.descricao.slice(0, 80)],
  };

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
    throw new Error(`PIX Santander (cobrança): resposta inválida (HTTP ${res.status}). ${res.body.slice(0, 300)}`);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(formatSantanderApiError(res.status, res.body, parsed));
  }

  let qrCodeText = extractPixEmvFromPayload(parsed);
  let qrCodeBase64 = extractQrImageBase64(parsed);
  let billPayload: Record<string, unknown> | null = null;

  if (!isPixEmvCopiaECola(qrCodeText)) {
    const billId = buildSantanderBillId(parsed, config.covenantCode, ids.bankNumber);
    if (billId) {
      try {
        billPayload = await fetchBillPixEmv(config, token, billId, payerDoc);
        const fromBill = extractPixEmvFromPayload(billPayload);
        if (isPixEmvCopiaECola(fromBill)) {
          qrCodeText = fromBill;
          const img = extractQrImageBase64(billPayload);
          if (img) qrCodeBase64 = img;
        }
      } catch (e) {
        console.warn('[santander] fetchBillPixEmv:', e instanceof Error ? e.message : e);
      }
    }
  }

  // Fallback final: se o Santander devolveu QUALQUER string começando com 000201 nos campos
  // conhecidos, aceitamos como EMV (mesmo curto/atípico) — a validação rígida ficou
  // travando produção em casos legítimos.
  if (!isPixEmvCopiaECola(qrCodeText)) {
    const candidatesForFallback: unknown[] = [
      parsed.qrCodePix,
      parsed.qr_code_pix,
      parsed.pixCopiaECola,
      parsed.emv,
      parsed.brCode,
      (parsed.bankslipData as Record<string, unknown> | undefined)?.qrCodePix,
      (parsed.bankSlipData as Record<string, unknown> | undefined)?.qrCodePix,
    ];
    for (const c of candidatesForFallback) {
      const s = String(c || '').trim();
      if (s.startsWith('000201') && s.length >= 60 && !/\s/.test(s)) {
        qrCodeText = s;
        break;
      }
    }
  }

  if (!qrCodeText || !qrCodeText.startsWith('000201')) {
    const fields = {
      qrCodePix_len: String(parsed.qrCodePix || '').length,
      qrCodePix_first80: String(parsed.qrCodePix || '').slice(0, 80),
      qr_code_pix_len: String(parsed.qr_code_pix || '').length,
      bs_qrCodePix_first80: String(
        (parsed.bankslipData as Record<string, unknown> | undefined)?.qrCodePix ||
          (parsed.bankSlipData as Record<string, unknown> | undefined)?.qrCodePix ||
          ''
      ).slice(0, 80),
      keys: Object.keys(parsed).slice(0, 30),
    };
    console.error('[santander] EMV ausente ou inválido', fields);
    throw new Error(
      `Santander não devolveu Pix copia e cola. Diagnóstico: ${JSON.stringify(fields)}. ` +
        `Confira logs do Vercel (Functions → gerar-pix) para ver o body completo.`
    );
  }

  const expiresAt = `${due}T23:59:59.000Z`;

  return {
    txid: (parsed.txId as string) || (parsed.txid as string) || txid,
    qrCodeText,
    qrCodeBase64,
    expiresAt,
    raw: {
      register: parsed,
      billQr: billPayload || undefined,
      billId: buildSantanderBillId(parsed, config.covenantCode, ids.bankNumber) || undefined,
    },
  };
}
