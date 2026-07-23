/**
 * API Vercel: gera cobrança PIX (Santander ou Mercado Pago) e registra em pix_charges.
 * POST /api/gerar-pix
 */
import { createClient } from '@supabase/supabase-js';
import { getAuthPayload } from '../server/lib/requireAuth.js';
import { mirrorMercadoPagoBankCharge } from '../server/lib/mirrorMercadoPagoCharge.js';
import { getServerFinanceProvider } from '../server/lib/financeProviderServer.js';
import { loadSantanderConfig } from '../server/lib/santander/config.js';
import { createSantanderPixCharge } from '../server/lib/santander/createPixCharge.js';
import { insertBankCharge } from '../server/lib/bankChargesDb.js';
import { isOriginAllowed } from '../server/lib/cors.js';
import { isValidCpf, onlyCpfDigits } from '../server/lib/cpf.js';
import { generatePixQrCodePngBase64 } from '../server/lib/qrCodeImage.js';
import { resolvePaymentLinkForCharge } from '../server/lib/paymentLink.js';
import { resolveChargeForPayment } from '../server/lib/parcelaChargeAdjust.js';

const STAFF_ROLES = ['admin', 'administrador', 'funcionario', 'coordenador', 'secretaria', 'professor'];

const MP_API = 'https://api.mercadopago.com/v1/payments';

export const config = {
  maxDuration: 30,
};

type GerarPixBody = {
  paymentLinkToken?: string;
  userId?: string;
  enrollmentId?: string;
  studentId: string;
  parcelaNumero: number;
  valor: number;
  studentName: string;
  studentEmail: string;
  dataVencimento?: string;
};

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

  let body: GerarPixBody;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  let { userId: bodyUserId, enrollmentId, studentId, parcelaNumero, valor, studentName, studentEmail, dataVencimento } = body;
  const authPayload = getAuthPayload(req);
  const supabase = createClient(supabaseUrl, supabaseKey);

  if (body.paymentLinkToken) {
    const linked = await resolvePaymentLinkForCharge(supabase, String(body.paymentLinkToken));
    if (!linked.ok) return jsonResponse({ error: linked.error }, linked.status);
    bodyUserId = linked.params.userId;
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

  const userId = (authPayload?.userId ?? (typeof bodyUserId === 'string' ? bodyUserId.trim() : '')).trim();
  if (!userId) {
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
      .from('pix_charges')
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
  const studentCpfRaw = (studentRow as { cpf?: string | null }).cpf || '';
  const studentDisplayName = (studentRow as { name?: string | null }).name || studentName || 'aluno';
  const isStaff = authPayload?.role && STAFF_ROLES.includes(String(authPayload.role).toLowerCase());
  const isOwner = studentUserId === userId.trim() || studentRow.id === userId.trim();
  if (!isStaff && !isOwner) {
    return jsonResponse({ error: 'Sem permissão para gerar cobrança para este aluno' }, 403);
  }

  let userCpf = '';
  let userAddress: {
    zip_code?: string | null;
    address?: string | null;
    street_number?: string | null;
    neighborhood?: string | null;
    city?: string | null;
    state?: string | null;
  } = {};
  if (studentUserId) {
    const { data: userRow } = await supabase
      .from('users')
      .select('cpf, zip_code, address, street_number, neighborhood, city, state')
      .eq('id', studentUserId)
      .maybeSingle();
    userCpf = (userRow as { cpf?: string })?.cpf || '';
    userAddress = (userRow as typeof userAddress) || {};
  }

  // Fallback: pega CPF também do registro do aluno (alguns cadastros legados não
  // têm CPF na tabela `users`, mas têm em `students`).
  const finalCpf = onlyCpfDigits(userCpf || studentCpfRaw);
  if (!isValidCpf(finalCpf)) {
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

  const { data: existingList, error: existingError } = await supabase
    .from('pix_charges')
    .select('*')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero)
    .eq('enrollment_id', enrollmentId || null)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1);

  if (existingError) {
    console.error('Erro ao verificar cobranças PIX existentes:', existingError);
  }

  const existing = Array.isArray(existingList) && existingList.length > 0 ? (existingList[0] as Record<string, unknown>) : null;
  if (existing) {
    const now = new Date();
    const expires = existing.expires_at ? new Date(existing.expires_at as string) : null;
    if (expires && !Number.isNaN(expires.getTime()) && expires < now) {
      await supabase.from('pix_charges').update({ status: 'expired' }).eq('id', existing.id).eq('status', 'pending');
    } else {
      const existingQrText = String(existing.qr_code_text || '').trim();
      const existingLooksEmv = existingQrText.startsWith('000201') && existingQrText.length >= 80;
      if (existingQrText && existingLooksEmv) {
        let existingQrImage = String(existing.qr_code || '').trim();
        // Fallback: se o provedor não tinha devolvido imagem, geramos a partir do EMV agora.
        if (!existingQrImage) {
          existingQrImage = await generatePixQrCodePngBase64(existingQrText);
          if (existingQrImage) {
            await supabase
              .from('pix_charges')
              .update({ qr_code: existingQrImage })
              .eq('id', existing.id);
          }
        }
        return jsonResponse(
          {
            qrCode: existingQrImage,
            qrCodeText: existingQrText,
            expiresAt: existing.expires_at || null,
            txid: existing.txid || '',
          },
          200
        );
      }
      await supabase.from('pix_charges').update({ status: 'expired' }).eq('id', existing.id).eq('status', 'pending');
    }
  }

  const provider = getServerFinanceProvider();

  if (provider === 'santander') {
    const cfg = loadSantanderConfig({ requireChargeFields: true });
    if (!cfg.ok) {
      const cfgError = cfg.error;
      return jsonResponse({ error: cfgError }, 503);
    }

    try {
      const pix = await createSantanderPixCharge(cfg.config, {
        valor: amount,
        descricao: description,
        studentName: studentName || 'Aluno',
        studentEmail,
        cpf: finalCpf,
        dataVencimento: dataVencimento || null,
        enrollmentId: enrollmentId || null,
        parcelaNumero,
        studentId,
        zipCode: userAddress.zip_code || null,
        streetName: userAddress.address || null,
        streetNumber: userAddress.street_number || null,
        neighborhood: userAddress.neighborhood || null,
        city: userAddress.city || null,
        state: userAddress.state || null,
      });

      // Santander (Hub de Cobrança) raramente devolve a imagem do QR. Geramos no backend
      // a partir do EMV quando vier vazia.
      const santanderQrImage =
        pix.qrCodeBase64 || (await generatePixQrCodePngBase64(pix.qrCodeText));

      const { error: insertError } = await supabase.from('pix_charges').insert({
        enrollment_id: enrollmentId || null,
        student_id: studentId,
        parcela_numero: parcelaNumero,
        valor: amount,
        data_vencimento: dataVencimento || null,
        txid: pix.txid,
        qr_code: santanderQrImage || null,
        qr_code_text: pix.qrCodeText,
        status: 'pending',
        expires_at: pix.expiresAt,
        gateway_response: pix.raw,
      });

      if (insertError) {
        return jsonResponse({ error: 'Erro ao salvar cobrança', details: insertError.message }, 500);
      }

      await insertBankCharge(supabase, {
        provider: 'santander',
        charge_type: 'pix',
        student_id: studentId,
        enrollment_id: enrollmentId || null,
        parcela_numero: parcelaNumero,
        valor: amount,
        data_vencimento: dataVencimento || null,
        provider_charge_id: pix.txid,
        provider_txid: pix.txid,
        request_payload: { descricao: description, valor: amount },
        response_payload: pix.raw,
        metadata: { provider: 'santander', student_id: studentId, parcela_numero: parcelaNumero },
      });

      return jsonResponse(
        {
          qrCode: santanderQrImage,
          qrCodeText: pix.qrCodeText,
          expiresAt: pix.expiresAt,
          txid: pix.txid,
        },
        200
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[gerar-pix] Santander:', msg);
      return jsonResponse({ error: msg }, 502);
    }
  }

  const mpToken = process.env.MP_ACCESS_TOKEN;
  if (!mpToken) {
    return jsonResponse(
      {
        error:
          'Configure Santander (SANTANDER_CLIENT_ID, SANTANDER_CLIENT_SECRET, SANTANDER_PIX_KEY) ou MP_ACCESS_TOKEN.',
      },
      503
    );
  }

  const nameParts = (studentName || 'Cliente').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Cliente';
  const lastName = nameParts.slice(1).join(' ') || ' ';
  const payerObj: Record<string, unknown> = {
    email: studentEmail,
    first_name: firstName,
    last_name: lastName,
    identification: { type: 'CPF', number: finalCpf },
  };

  const mpBody = {
    transaction_amount: amount,
    description,
    payment_method_id: 'pix',
    payer: payerObj,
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
    const msg = (mpData as { message?: string; error?: string }).message || (mpData as { error?: string }).error || 'Erro ao criar cobrança PIX';
    return jsonResponse({ error: msg, details: mpData }, 502);
  }

  const txid = String((mpData as { id?: unknown }).id ?? '');
  const poi = (mpData as { point_of_interaction?: { transaction_data?: Record<string, unknown> } }).point_of_interaction || {};
  const txData = poi.transaction_data || {};
  let qrCodeBase64 = (txData.qr_code_base64 as string) || '';
  const qrCodeText = (txData.qr_code as string) || '';
  const dateOfExpiration = (mpData as { date_of_expiration?: string }).date_of_expiration || null;

  // Fallback: se MP não devolveu imagem, geramos no backend a partir do EMV.
  if (!qrCodeBase64 && qrCodeText) {
    qrCodeBase64 = await generatePixQrCodePngBase64(qrCodeText);
  }

  const { error: insertError } = await supabase.from('pix_charges').insert({
    enrollment_id: enrollmentId || null,
    student_id: studentId,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    txid: txid || null,
    qr_code: qrCodeBase64 || null,
    qr_code_text: qrCodeText || null,
    status: 'pending',
    expires_at: dateOfExpiration,
    gateway_response: mpData,
  });

  if (insertError) {
    return jsonResponse({ error: 'Erro ao salvar cobrança', details: insertError.message }, 500);
  }

  await mirrorMercadoPagoBankCharge({
    supabase,
    charge_type: 'pix',
    student_id: studentId,
    enrollment_id: enrollmentId || null,
    parcela_numero: parcelaNumero,
    valor: amount,
    data_vencimento: dataVencimento || null,
    provider_charge_id: txid || null,
    provider_txid: txid || null,
    request_payload: mpBody as Record<string, unknown>,
    response_payload: mpData as Record<string, unknown>,
  });

  return jsonResponse(
    {
      qrCode: qrCodeBase64,
      qrCodeText,
      expiresAt: dateOfExpiration,
      txid,
    },
    200
  );
}
