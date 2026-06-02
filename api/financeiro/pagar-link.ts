import { createClient } from '@supabase/supabase-js';
import { resolvePaymentLinkForCharge } from '../../server/lib/paymentLink.js';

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

  let body: { token?: string; method?: 'pix' | 'boleto' };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }
  const method = body.method === 'boleto' ? 'boleto' : 'pix';
  const token = String(body.token || '').trim();
  const resolved = await resolvePaymentLinkForCharge(supabase, token);
  if (!resolved.ok) return jsonResponse({ error: resolved.error }, resolved.status);

  const targetPath = method === 'boleto' ? '/api/gerar-boleto' : '/api/gerar-pix';
  const origin = new URL(req.url).origin;
  const res = await fetch(`${origin}${targetPath}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(resolved.params),
  });
  const data = await res.json().catch(() => ({}));
  return jsonResponse(data, res.status);
}
