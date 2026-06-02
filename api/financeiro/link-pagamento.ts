import { createClient } from '@supabase/supabase-js';
import {
  fetchPaymentLinkByToken,
  isParcelaAlreadyPaid,
  paymentLinkToPublicPayload,
} from '../../server/lib/paymentLink.js';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') return jsonResponse({ error: 'Método não permitido' }, 405);

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return jsonResponse({ error: 'Supabase não configurado' }, 500);
  const supabase = createClient(supabaseUrl, supabaseKey);

  let body: { token?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }
  const token = String(body.token || '').trim();
  const fetched = await fetchPaymentLinkByToken(supabase, token);
  if (!fetched.ok) return jsonResponse({ error: fetched.error }, fetched.status);

  const row = fetched.row;
  const alreadyPaid = await isParcelaAlreadyPaid(
    supabase,
    row.student_id,
    row.enrollment_id,
    row.parcela_numero
  );
  const { data: school } = await supabase
    .from('school_settings')
    .select('name, logo_url')
    .limit(1)
    .maybeSingle();

  return jsonResponse(paymentLinkToPublicPayload(row, school || {}, alreadyPaid), 200);
}
