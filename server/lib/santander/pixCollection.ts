import type { SantanderConfig } from './config.js';
import { getSantanderAccessToken } from './auth.js';
import { santanderJsonHeaders } from './apiHeaders.js';
import { formatSantanderApiError } from './errors.js';
import { santanderHttpsRequest } from './https.js';
import { inferPixDictKeyType } from './pixKeyType.js';
import { buildPixTxid, type CreateSantanderPixInput, type CreateSantanderPixResult } from './pixCob.js';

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
  return {
    nsuCode: `${stamp}${parcelaNumero}`.slice(0, 20),
    bankNumber: `${parcelaNumero}${sid}${stamp}`.replace(/\D/g, '').slice(0, 13).padStart(13, '0'),
    clientNumber: `${sid}p${parcelaNumero}`.slice(0, 15),
    participantCode: `parcela-${parcelaNumero}`.slice(0, 25),
  };
}

function extractQrFromResponse(parsed: Record<string, unknown>): { qrCodeText: string; qrCodeUrl: string } {
  const bs = (parsed.bankslipData || parsed.bankSlipData) as Record<string, unknown> | undefined;
  const qrCodeText =
    String(parsed.qrCodePix || parsed.qr_code_pix || bs?.qrCodePix || bs?.qr_code_pix || '').trim();
  const qrCodeUrl = String(parsed.qrCodeUrl || parsed.qr_code_url || bs?.qrCodeUrl || '').trim();
  return { qrCodeText, qrCodeUrl };
}

/**
 * PIX recebimento via Hub de Cobrança (produto "Pix - Geração de QR Code" / emissão de boletos).
 * POST /collection_bill_management/v2/workspaces/{workspaceId}/bank_slips
 */
export async function createSantanderPixCollection(
  config: SantanderConfig,
  input: CreateSantanderPixInput
): Promise<CreateSantanderPixResult> {
  if (!config.workspaceId || !config.covenantCode) {
    throw new Error(
      'Configure SANTANDER_WORKSPACE_ID e SANTANDER_COVENANT_CODE no Vercel (Hub de Cobrança). ' +
        'Crie o workspace no portal Santander ou peça o código do convênio ao gerente.'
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
  const payerDoc = cpf.length >= 11 ? cpf.slice(0, 11) : '00000000000';
  const payerName = (input.studentName || 'Pagador').slice(0, 40);
  const pixType = inferPixDictKeyType(config.pixKey);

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
      address: 'Nao informado',
      neighborhood: 'Centro',
      city: 'Sao Paulo',
      state: 'SP',
      zipCode: '01001000',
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
      dictKey: config.pixKey,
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

  const { qrCodeText, qrCodeUrl } = extractQrFromResponse(parsed);
  if (!qrCodeText) {
    throw new Error(
      'Cobrança registrada no Santander, mas sem qrCodePix na resposta. Confira convênio, workspace e chave PIX.'
    );
  }

  const expiresAt = `${due}T23:59:59.000Z`;

  return {
    txid: (parsed.txId as string) || (parsed.txid as string) || txid,
    qrCodeText,
    qrCodeBase64: '',
    expiresAt,
    raw: { ...parsed, qrCodeUrl: qrCodeUrl || undefined },
  };
}
