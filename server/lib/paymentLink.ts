import type { SupabaseClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';

export type PaymentLinkRow = {
  id: string;
  token: string;
  enrollment_id: string | null;
  student_id: string;
  parcela_numero: number;
  valor_cobranca: number;
  valor_cheio: number | null;
  desconto: number | null;
  data_vencimento: string | null;
  course_name: string | null;
  student_display_name: string | null;
  student_email: string;
  expires_at: string | null;
  revoked_at: string | null;
};

export function generatePaymentLinkToken(): string {
  return randomBytes(24).toString('base64url');
}

function rowToContext(row: PaymentLinkRow) {
  return {
    token: row.token,
    enrollmentId: row.enrollment_id,
    studentId: row.student_id,
    parcelaNumero: row.parcela_numero,
    valorCobranca: Number(row.valor_cobranca),
    valorCheio: row.valor_cheio != null ? Number(row.valor_cheio) : null,
    desconto: row.desconto != null ? Number(row.desconto) : null,
    dataVencimento: row.data_vencimento,
    courseName: row.course_name,
    studentName: row.student_display_name || 'Aluno',
    studentEmail: row.student_email,
  };
}

export async function fetchPaymentLinkByToken(
  supabase: SupabaseClient,
  token: string
): Promise<{ ok: true; row: PaymentLinkRow } | { ok: false; error: string; status: number }> {
  const t = (token || '').trim();
  if (!t || t.length < 16) {
    return { ok: false, error: 'Link inválido', status: 400 };
  }

  const { data, error } = await supabase
    .from('parcela_payment_links')
    .select('*')
    .eq('token', t)
    .maybeSingle();

  if (error) {
    return { ok: false, error: 'Erro ao validar link', status: 500 };
  }
  if (!data) {
    return { ok: false, error: 'Link não encontrado ou expirado', status: 404 };
  }

  const row = data as PaymentLinkRow;
  if (row.revoked_at) {
    return { ok: false, error: 'Este link foi cancelado', status: 410 };
  }
  if (row.expires_at) {
    const exp = new Date(row.expires_at);
    if (!Number.isNaN(exp.getTime()) && exp < new Date()) {
      return { ok: false, error: 'Este link expirou', status: 410 };
    }
  }

  return { ok: true, row };
}

export async function isParcelaAlreadyPaid(
  supabase: SupabaseClient,
  studentId: string,
  enrollmentId: string | null,
  parcelaNumero: number
): Promise<boolean> {
  let q = supabase
    .from('student_finance_payments')
    .select('id')
    .eq('student_id', studentId)
    .eq('parcela_numero', parcelaNumero);
  if (enrollmentId) {
    q = q.eq('enrollment_id', enrollmentId);
  }
  const { data } = await q.maybeSingle();
  return Boolean(data);
}

export async function resolvePaymentLinkForCharge(
  supabase: SupabaseClient,
  token: string
): Promise<
  | {
      ok: true;
      params: {
        userId: string;
        enrollmentId: string | null;
        studentId: string;
        parcelaNumero: number;
        valor: number;
        studentName: string;
        studentEmail: string;
        dataVencimento: string | null;
      };
    }
  | { ok: false; error: string; status: number }
> {
  const fetched = await fetchPaymentLinkByToken(supabase, token);
  if (!fetched.ok) return fetched;

  const row = fetched.row;
  const paid = await isParcelaAlreadyPaid(
    supabase,
    row.student_id,
    row.enrollment_id,
    row.parcela_numero
  );
  if (paid) {
    return { ok: false, error: 'Esta parcela já foi paga', status: 400 };
  }

  const { data: studentRow } = await supabase
    .from('students')
    .select('id, user_id, name, email')
    .eq('id', row.student_id)
    .maybeSingle();

  const userId =
    (studentRow as { user_id?: string } | null)?.user_id?.trim() ||
    row.student_id;

  const ctx = rowToContext(row);
  return {
    ok: true,
    params: {
      userId,
      enrollmentId: ctx.enrollmentId,
      studentId: ctx.studentId,
      parcelaNumero: ctx.parcelaNumero,
      valor: ctx.valorCobranca,
      studentName: (studentRow as { name?: string })?.name || ctx.studentName,
      studentEmail: (studentRow as { email?: string })?.email || ctx.studentEmail,
      dataVencimento: ctx.dataVencimento,
    },
  };
}

export function paymentLinkToPublicPayload(
  row: PaymentLinkRow,
  school: { name?: string; logo_url?: string },
  alreadyPaid: boolean
) {
  const ctx = rowToContext(row);
  const valorCheio = ctx.valorCheio ?? ctx.valorCobranca;
  const desconto =
    ctx.desconto ??
    (valorCheio > ctx.valorCobranca ? Math.round((valorCheio - ctx.valorCobranca) * 100) / 100 : 0);

  return {
    ok: true as const,
    alreadyPaid,
    schoolName: school.name || 'Instituição de Ensino',
    schoolLogo: school.logo_url || null,
    studentName: ctx.studentName,
    courseName: ctx.courseName,
    parcelaNumero: ctx.parcelaNumero,
    descricao: `Parcela de ${ctx.studentName}`,
    valorCheio,
    desconto: desconto > 0 ? desconto : 0,
    valorTotal: ctx.valorCobranca,
    dataVencimento: ctx.dataVencimento,
  };
}
