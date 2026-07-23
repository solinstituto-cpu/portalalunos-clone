/**
 * API Vercel: gera boleto via Santander (Hub de Cobrança) ou Mercado Pago e registra em boleto_charges.
 * POST /api/gerar-boleto
 */
import { createClient } from '@supabase/supabase-js';
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { mirrorMercadoPagoBankCharge } from '../server/lib/mirrorMercadoPagoCharge.js';
import { getServerFinanceProvider } from '../server/lib/financeProviderServer.js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { createSantanderBoleto } from '../server/lib/santander/boletoCollection.js';
import { insertBankCharge } from '../server/lib/bankChargesDb.js';
import { isOriginAllowed } from '../server/lib/cors.js';
import { isValidCpf } from '../server/lib/cpf.js';
import { resolvePaymentLinkForCharge } from '../server/lib/paymentLink.js';
import { resolveChargeForPayment } from '../server/lib/parcelaChargeAdjust.js';

const STAFF_ROLES = ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'];

const MP_API = 'https://api.mercadopago.com/v1/payments';

export const config = {
  maxDuration: 30,
};

function onlyDigits(s: string): string {
  return (s || '').replace(/\D/g, '');
}

function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido' }, 405);
  }
  if (!isOriginAllowed(req)) {
    return jsonResponse({ error: 'Origem não permitida (ALLOWED_ORIGINS)' }, 403);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: 'Supabase não configurado' }, 500);
  }

  let body: {
    paymentLinkToken?: string;
    userId?: string;
    enrollmentId?: string;
    studentId: string;
    parcelaNumero: number;
    valor: number;
    studentName: string;
    studentEmail: string;
    studentCpf?: string;
    dataVencimento?: string;
    zipCode?: string;
    streetName?: string;
    streetNumber?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  let {
    userId,
    enrollmentId,
    studentId,
    parcelaNumero,
    valor,
    studentName,
    studentEmail,
    studentCpf,
    dataVencimento,
    zipCode,
    streetName,
    streetNumber,
    neighborhood,
    city,
    state,
  } = body;

  const supabase = createClient(supabaseUrl, supabaseKey);
  if (body.paymentLinkToken) {
    const linked = await resolvePaymentLinkForCharge(supabase, String(body.paymentLinkToken));
    if (!linked.ok) return jsonResponse({ error: linked.error }, linked.status);
    userId = linked.params.userId;
    enrollmentId = linked.params.enrollmentId || undefined;
    studentId = linked.params.studentId;
    parcelaNumero = linked.params.parcelaNumero;
    valor = linked.params.valor;
    studentName = linked.params.studentName;
    studentEmail = linked.params.studentEmail;
    dataVencimento = linked.params.dataVencimento || undefined;
  }

  if (!studentId || parcelaNumero == null || valor == null || !studentEmail) {
    return jsonResponse({ error: 'Campos obrigatórios: studentId, parcelaNumero, valor, studentEmail' }, 400);
  }

  const authPayload = getAuthPayload(req);
  const effectiveUserId = (authPayload?.userId ?? (typeof userId === 'string' ? userId.trim() : '')).trim();
  if (!effectiveUserId) {
    return jsonResponse({ error: 'Usuário não identificado (faça login ou envie userId)' }, 403);
  }

  let amount = Number(valor);
  if (isNaN(amount) || amount <= 0) {
    return jsonResponse({ error: 'Valor inválido' }, 400);
  }

  const adjusted = await resolveChargeForPayment(supabase, {
    studentId,
    enrollmentId: enrollmentId || null,
    parcelaNumero,
    valorInformado: amount,
    dataVencimentoInformada: dataVencimento || null,
  });
  amount = adjusted.valorCobranca;
  dataVencimento = adjusted.dataVencimentoEfetiva;

  if (adjusted.ajustado) {
    await supabase
      .from('boleto_charges')
      .update({ status: 'expired' })
      .eq('student_id', studentId)
      .eq('parcela_numero', parcelaNumero)
      .eq('enrollment_id', enrollmentId || null)
      .eq('status', 'pending');
  }

  const description = `Parcela ${parcelaNumero} - ${studentName || 'Aluno'}`.slice(0, 255);
  const { data: studentRow, error: studentError } = await supabase
    .from('students')
    .select('id, user_id, cpf, name')
    .eq('id', studentId)
    .maybeSingle();
  if (studentError || !studentRow) {
    return jsonResponse({ error: 'Aluno não encontrado' }, 404);
  }
  const studentUserId = (studentRow as { user_id?: string }).user_id;
  const studentCpfFromTable = (studentRow as { cpf?: string | null }).cpf || '';
  const studentDisplayName = (studentRow as { name?: string | null }).name || studentName || 'aluno';
  const isStaff = authPayload?.role && STAFF_ROLES.includes(String(authPayload.role).toLowerCase());
  const isOwner = studentUserId === effectiveUserId || studentRow.id === effectiveUserId;
  if (!isStaff && !isOwner) {
    return jsonResponse({ error: 'Sem permissão para gerar boleto para este aluno' }, 403);
  }

  let userRow: Record<string, unknown> | null = null;
  if (studentUserId) {
    const { data } = await supabase
      .from('users')
      .select('cpf, address, street_number, complement, neighborhood, city, state, zip_code')
      .eq('id', studentUserId)
      .maybeSingle();
    userRow = data as Record<string, unknown> | null;
  }
  const cpf = onlyDigits(studentCpf || (userRow as { cpf?: string })?.cpf || studentCpfFromTable);
  if (!isValidCpf(cpf)) {
    return jsonResponse(
      {
        error:
          `CPF do aluno ${studentDisplayName} está ausente ou inválido. ` +
          'O Santander exige CPF válido do pagador para gerar a cobrança. ' +
          'Cadastre o CPF correto na ficha do aluno e tente novamente.',
      },
      400
    );
  }

  const { data: existingList } = await supabase
    .from('boleto_charges')
    .select('id, txid, digitable_line, pdf_url, status')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('enrollment_id', enrollmentId || null)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1);

  const existing = Array.isArray(existingList) && existingList.length > 0 ? existingList[0] : null;
  if (existing) {
    const dl = String((existing as { digitable_line?: string }).digitable_line || '').trim();
    if (dl) {
      return jsonResponse(
        {
          txid: (existing as { txid?: string }).txid || '',
          digitableLine: dl,
          pdfUrl: (existing as { pdf_url?: string }).pdf_url || '',
        },
        200
      );
    }
    await supabase.from('boleto_charges').update({ status: 'expired' }).eq('id', (existing as { id: string }).id);
  }

  const provider = getServerFinanceProvider();

  if (provider === 'santander') {
    const cfg = loadSantanderConfig({ requireChargeFields: true });
    if (!cfg.ok) {
      const cfgError = cfg.error;
      return jsonResponse({ error: cfgError }, 503);
    }

    try {
      const result = await createSantanderBoleto(cfg.config, {
        valor: amount,
        descricao: description,
        studentName: studentName || 'Aluno',
        studentEmail,
        cpf,
        dataVencimento: dataVencimento || null,
        enrollmentId: enrollmentId || null,
        parcelaNumero,
        studentId,
        zipCode: zipCode || (userRow as { zip_code?: string })?.zip_code,
        streetName: streetName || (userRow as { address?: string })?.address,
        streetNumber: streetNumber || (userRow as { street_number?: string })?.street_number,
        neighborhood: neighborhood || (userRow as { neighborhood?: string })?.neighborhood,
        city: city || (userRow as { city?: string })?.city,
        state: state || (userRow as { state?: string })?.state,
      });

      const { error: insertError } = await supabase.from('boleto_charges').insert({
        enrollment_id: enrollmentId || null,
        student_id: studentId,
        parcela_numero: parcelaNumero,
        valor: amount,
        data_vencimento: dataVencimento || null,
        txid: result.txid,
        barcode: result.barcode || null,
        digitable_line: result.digitableLine,
        pdf_url: result.pdfUrl,
        status: 'pending',
        expires_at: result.expiresAt,
        gateway_response: result.raw,
      });

      if (insertError) {
        return jsonResponse({ error: 'Erro ao salvar boleto', details: insertError.message }, 500);
      }

      await insertBankCharge(supabase, {
        provider: 'santander',
        charge_type: 'boleto',
        student_id: studentId,
        enrollment_id: enrollmentId || null,
        parcela_numero: parcelaNumero,
        valor: amount,
        data_vencimento: dataVencimento || null,
        provider_charge_id: result.txid,
        provider_txid: result.txid,
        request_payload: { descricao: description, valor: amount },
        response_payload: result.raw,
        metadata: { provider: 'santander', student_id: studentId, parcela_numero: parcelaNumero },
      });

      return jsonResponse(
        {
          txid: result.txid,
          digitableLine: result.digitableLine,
          pdfUrl: result.pdfUrl || '',
        },
        200
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[gerar-boleto] Santander:', msg);
      return jsonResponse({ error: msg }, 502);
    }
  }

  // Fallback Mercado Pago
  const mpToken = process.env.MP_ACCESS_TOKEN;
  if (!mpToken) {
    return jsonResponse(
      {
        error:
          'Boleto: configure Santander (SANTANDER_*) ou MP_ACCESS_TOKEN.',
      },
      503
    );
  }

  const nameParts = (studentName || 'Cliente').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Cliente';
  const lastName = nameParts.slice(1).join(' ') || ' ';

  const payer: Record<string, unknown> = {
    email: studentEmail,
    first_name: firstName,
    last_name: lastName,
  };
  if (cpf.length >= 11) {
    payer.identification = { type: 'CPF', number: cpf.slice(0, 11) };
  }
  const zip = onlyDigits(zipCode || (userRow as { zip_code?: string })?.zip_code || '');
  payer.address = {
    zip_code: zip.slice(0, 8) || '00000000',
    street_name: streetName || (userRow as { address?: string })?.address || 'Não informado',
    street_number: String(streetNumber || (userRow as { street_number?: string })?.street_number || 'S/N').slice(0, 20),
    neighborhood: neighborhood || (userRow as { neighborhood?: string })?.neighborhood || 'Não informado',
    city: city || (userRow as { city?: string })?.city || 'Não informado',
    federal_unit: ((state || (userRow as { state?: string })?.state || 'SP') as string).slice(0, 2),
  };

  const now = new Date();
  const minExpDate = new Date(now);
  minExpDate.setDate(minExpDate.getDate() + 1);
  const maxExpDate = new Date(now);
  maxExpDate.setDate(maxExpDate.getDate() + 28);

  let expDate: Date;
  if (dataVencimento) {
    const requested = new Date(dataVencimento + 'T23:59:59');
    if (requested < minExpDate) expDate = minExpDate;
    else if (requested > maxExpDate) expDate = maxExpDate;
    else expDate = requested;
  } else {
    expDate = new Date(now);
    expDate.setDate(expDate.getDate() + 3);
  }

  const yyyy = expDate.getFullYear();
  const mmStr = String(expDate.getMonth() + 1).padStart(2, '0');
  const dd = String(expDate.getDate()).padStart(2, '0');
  const expirationDate = `${yyyy}-${mmStr}-${dd}T23:59:59.000-03:00`;

  const mpBody: Record<string, unknown> = {
    transaction_amount: amount,
    description,
    payment_method_id: 'bolbradesco',
    payer,
    date_of_expiration: expirationDate,
  };

  const mpRes = await fetch(MP_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${mpToken}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': crypto.randomUUID(),
    },
    body: JSON.stringify(mpBody),
  });
  const mpData = await mpRes.json().catch(() => ({}));
  if (!mpRes.ok) {
    const msg = (mpData as { message?: string }).message || (mpData as { error?: string }).error || 'Erro ao gerar boleto';
    return jsonResponse({ error: msg, details: mpData }, 502);
  }

  const txid = String((mpData as { id?: unknown }).id ?? '');
  const transactionDetails = (mpData as { transaction_details?: { external_resource_url?: string; bank_transfer_id?: string } }).transaction_details || {};
  const externalResourceUrl = transactionDetails.external_resource_url || '';
  const barcode = (mpData as { barcode?: { content?: string } }).barcode?.content || null;
  const digitableLine = transactionDetails.bank_transfer_id || barcode || '';

  const { error: insertError } = await supabase.from('boleto_charges').insert({
    enrollment_id: enrollmentId || null,
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    txid: txid || null,
    barcode,
    digitable_line: digitableLine || (barcode ?? null),
    pdf_url: externalResourceUrl || null,
    status: 'pending',
    expires_at: dataVencimento ? new Date(dataVencimento + 'T23:59:59').toISOString() : null,
    gateway_response: mpData,
  });

  if (insertError) {
    return jsonResponse({ error: 'Erro ao salvar cobrança', details: insertError.message }, 500);
  }

  await mirrorMercadoPagoBankCharge({
    supabase,
    charge_type: 'boleto',
    student_id: studentId,
    enrollment_id: enrollmentId || null,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    provider_charge_id: txid || null,
    provider_txid: txid || null,
    barcode: barcode ? String(barcode) : null,
    digitable_line: digitableLine || (barcode ? String(barcode) : '') || null,
    pdf_url: externalResourceUrl || null,
    request_payload: mpBody as Record<string, unknown>,
    response_payload: mpData as Record<string, unknown>,
  });

  return jsonResponse(
    {
      txid,
      digitableLine: digitableLine || barcode || '',
      pdfUrl: externalResourceUrl || null,
    },
    200
  );
}
