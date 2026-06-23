import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { formatDatePtBr } from "./formatDatePtBr.ts";

export type MatriculaEmailBody = {
  nome_aluno?: string;
  nome_curso?: string;
  nome_turma?: string;
  data_matricula?: string;
  data_inicio?: string;
  enrollment_id?: string;
};

type SchoolRow = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  coordinator_name?: string | null;
} | null;

export async function resolveMatriculaEmailVars(
  supabase: SupabaseClient,
  body: MatriculaEmailBody,
  school: SchoolRow,
  linkPortal: string
): Promise<Record<string, string>> {
  let dataInicioRaw = String(body.data_inicio || "").trim();

  const enrollmentId = String(body.enrollment_id || "").trim();
  if (enrollmentId) {
    const { data: enr } = await supabase
      .from("student_enrollments")
      .select("data_inicio_prevista")
      .eq("id", enrollmentId)
      .maybeSingle();
    const fromDb = enr?.data_inicio_prevista ? String(enr.data_inicio_prevista).slice(0, 10) : "";
    if (!dataInicioRaw && fromDb) dataInicioRaw = fromDb;
  }

  const dataMatricula =
    String(body.data_matricula || "").trim() ||
    new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const dataInicio = formatDatePtBr(dataInicioRaw, "—");

  const emailContato = (school?.email || "").trim();
  const linkEmailContato = emailContato ? `mailto:${emailContato}` : "#";
  const nomeRemetente = (school?.coordinator_name || "").trim() || "Secretaria Acadêmica";

  return {
    nome_aluno: String(body.nome_aluno || "").trim(),
    nome_curso: String(body.nome_curso || "—").trim() || "—",
    nome_turma: String(body.nome_turma || "—").trim() || "—",
    data_matricula: dataMatricula,
    data_inicio: dataInicio,
    nome_escola: (school?.name || "").trim() || "—",
    email_contato: emailContato || "—",
    link_email_contato: linkEmailContato,
    telefone_contato: (school?.phone || "").trim() || "—",
    nome_remetente: nomeRemetente,
    link_portal: linkPortal,
  };
}
