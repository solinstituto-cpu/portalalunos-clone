/**
 * POST /api/financeiro/cancelar-cobranca
 * Body: { type: 'pix' | 'boleto', chargeId: string }
 * Requer: Authorization Bearer (JWT) com role de staff.
 */
import { createClient } from '@supabase/supabase-js';
import { requireStaff, jsonResponse } from '../../server/lib/requireAuth.js';

export async function POST(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido' }, 405);
  }

  const auth = requireStaff(req);
  if (!auth.ok) {
    const fail = auth as { ok: false; status: number; body: { error: string } };
    return jsonResponse(fail.body, fail.status);
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ error: 'Supabase não configurado' }, 500);
  }

  let body: { type?: string; chargeId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Body JSON inválido' }, 400);
  }

  const type = body.type === 'boleto' ? 'boleto' : 'pix';
  const chargeId = typeof body.chargeId === 'string' ? body.chargeId.trim() : '';
  if (!chargeId) {
    return jsonResponse({ error: 'chargeId obrigatório' }, 400);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const table = type === 'boleto' ? 'boleto_charges' : 'pix_charges';

  const { data: row, error: fetchErr } = await supabase
    .from(table)
    .select('id, status')
    .eq('id', chargeId)
    .maybeSingle();

  if (fetchErr || !row) {
    return jsonResponse({ error: 'Cobrança não encontrada' }, 404);
  }

  const status = (row as { status?: string }).status;
  if (status !== 'pending' && status !== 'pendente') {
    return jsonResponse({ error: 'Só é possível cancelar cobrança pendente' }, 400);
  }

  const { error: updateErr } = await supabase
    .from(table)
    .update({ status: 'cancelled' })
    .eq('id', chargeId);

  if (updateErr) {
    return jsonResponse({ error: updateErr.message || 'Erro ao cancelar' }, 500);
  }
  return jsonResponse({ ok: true });
}
