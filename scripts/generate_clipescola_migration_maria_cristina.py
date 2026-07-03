#!/usr/bin/env python3
"""Gera SQL de migração financeira — Planilha ClipEscola Maria Cristina dos Santos."""
import csv
import re
from collections import defaultdict
from pathlib import Path

CSV_PATH = Path(
    r"c:\Users\User\Downloads\Planilha Base 15.06.2026 ClipEscola - Maria Cristina dos Santos.csv"
)
OUT_SQL = (
    Path(__file__).resolve().parent.parent
    / "supabase-migracao-financeiro-clipescola-maria-cristina-dos-santos.sql"
)


def parse_money(s: str) -> float:
    if not s:
        return 0.0
    s = s.replace("R$", "").strip().strip('"')
    if re.search(r",\d{2}$", s):
        s = s.replace(".", "").replace(",", ".")
    else:
        s = s.replace(",", "")
    try:
        return float(s)
    except ValueError:
        return 0.0


def parse_pct(s: str) -> float:
    if not s:
        return 0.0
    s = s.strip().strip('"').replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0


def parse_date(s: str) -> str | None:
    if not s or not s.strip():
        return None
    d, m, y = s.strip().split("/")
    return f"{y}-{m.zfill(2)}-{d.zfill(2)}"


def sql_str(s: str | None) -> str:
    if s is None:
        return "NULL"
    return "'" + s.replace("'", "''") + "'"


def sql_date(d: str | None) -> str:
    return "NULL" if not d else f"{sql_str(d)}::date"


def load_rows():
    rows = []
    with CSV_PATH.open(newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for r in reader:
            plan = (r.get("Parcela / Plano") or "").strip()
            m = re.match(r"(\d+)\s*/\s*(\d+)", plan)
            if not m:
                continue
            parcela_num, total = int(m.group(1)), int(m.group(2))
            rows.append(
                {
                    "nome": (r.get("Aluno / Responsável") or "").strip(),
                    "email": (r.get("Email Responsável") or "").strip().lower(),
                    "parcela": parcela_num,
                    "plano_total": total,
                    "valor_cheio": parse_money(r.get("Valor (R$) Parcela Cheia", "")),
                    "desconto_pct": parse_pct(r.get("Desconto (%)", "")),
                    "valor_desc": parse_money(
                        r.get("Valor (R$) Parcela com desconto", "")
                    ),
                    "vencimento": parse_date(r.get("Vencimento", "")),
                    "data_pag": parse_date(r.get("Data de Pagamento", "")),
                    "status": (r.get("Status") or "").strip(),
                    "valor_pago": parse_money(r.get("Valor Pago (R$)", "")),
                }
            )
    return rows


def parcela_sistema(r: dict) -> int:
    """1/1 = taxa (parcela 0). Demais = número da coluna Parcela/Plano."""
    if r["plano_total"] == 1:
        return 0
    return r["parcela"]


def is_mensal(r: dict) -> bool:
    return r["plano_total"] > 1


def dedupe_parcelas(parcel_staging: list[dict]) -> tuple[list[dict], list[str]]:
    """Uma linha por parcela_sistema; em conflito, prioriza plano com maior total."""
    warnings: list[str] = []
    by_num: dict[int, dict] = {}
    for p in parcel_staging:
        num = p["parcela_sistema"]
        prev = by_num.get(num)
        if prev is None:
            by_num[num] = p
            continue
        if p["plano_total"] > prev["plano_total"]:
            warnings.append(
                f"parcela {num}: plano 1/{prev['plano_total']} substituído por 1/{p['plano_total']}"
            )
            by_num[num] = p
        elif p["plano_total"] < prev["plano_total"]:
            warnings.append(
                f"parcela {num}: plano 1/{p['plano_total']} ignorado (mantido 1/{prev['plano_total']})"
            )
        else:
            warnings.append(
                f"parcela {num}: linha duplicada 1/{p['plano_total']} ignorada"
            )
    return sorted(by_num.values(), key=lambda x: x["parcela_sistema"]), warnings


def build_student_contracts(rows):
    """Um contrato por aluno (nome+email); só linhas presentes na planilha."""
    by_student = defaultdict(list)
    for r in rows:
        by_student[(r["nome"], r["email"])].append(r)

    contracts = []
    for (nome, email), lines in sorted(by_student.items(), key=lambda x: x[0][0]):
        lines_sorted = sorted(lines, key=lambda x: (x["plano_total"], x["parcela"]))

        parcel_staging = []
        for r in lines_sorted:
            parcel_staging.append(
                {
                    **r,
                    "parcela_sistema": parcela_sistema(r),
                    "linha_tipo": "taxa" if r["plano_total"] == 1 else "mensal",
                }
            )

        deduped, dedupe_warnings = dedupe_parcelas(parcel_staging)
        mensal_dedup = [r for r in deduped if is_mensal(r)]

        if mensal_dedup:
            nums = sorted({r["parcela"] for r in mensal_dedup})
            contiguous = nums == list(range(1, len(nums) + 1))
            num_parcelas = len(mensal_dedup) if contiguous else max(nums)
            ref = mensal_dedup[0]
            primeira_data = ref["vencimento"]
            cheios = [round(r["valor_cheio"], 2) for r in mensal_dedup if r["parcela"] > 1]
            if not cheios:
                cheios = [round(r["valor_cheio"], 2) for r in mensal_dedup]
            cheio = max(set(cheios), key=cheios.count)
            desc_ref = next(
                r for r in mensal_dedup if round(r["valor_cheio"], 2) == cheio
            )
        else:
            num_parcelas = 1
            ref = deduped[0] if deduped else lines_sorted[0]
            primeira_data = ref["vencimento"]
            cheio = ref["valor_cheio"]
            desc_ref = ref

        taxas = [r for r in deduped if not is_mensal(r)]
        valor_matricula = taxas[0]["valor_desc"] if taxas else None
        taxa_venc = taxas[0]["vencimento"] if taxas else None
        dia = int(primeira_data.split("-")[2]) if primeira_data else 10

        contracts.append(
            {
                "nome": nome,
                "email": email,
                "num_parcelas": num_parcelas,
                "data_vencimento": primeira_data,
                "dia_vencimento": dia,
                "valor_cheio": cheio,
                "valor_desc": desc_ref["valor_desc"],
                "valor_matricula": valor_matricula,
                "data_inicio_prevista": taxa_venc,
                "parcelas": deduped,
                "parcelas_planilha": len(deduped),
                "parcelas_planilha_raw": len(lines_sorted),
                "plano_total_max": max(r["plano_total"] for r in lines_sorted),
                "gaps": not contiguous if mensal_dedup else False,
                "dedupe_warnings": dedupe_warnings,
            }
        )
    return contracts


def student_match_sql(alias_csv: str = "c") -> str:
    c = alias_csv
    return f"""(
    (
      {c}.csv_email IS NOT NULL AND {c}.csv_email <> ''
      AND lower(trim(coalesce(s.email, ''))) = {c}.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower({c}.csv_nome))
    )
    OR (
      {c}.csv_email IS NOT NULL AND {c}.csv_email <> ''
      AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = {c}.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower({c}.csv_nome))
    )
    OR (
      ({c}.csv_email IS NULL OR {c}.csv_email = '')
      AND unaccent(lower(s.name)) = unaccent(lower({c}.csv_nome))
    )
  )"""


def generate_sql(contracts):
    aluno_values = [
        f"    ({sql_str(c['nome'])}, {sql_str(c['email'] or None)})"
        for c in contracts
    ]

    lines = [
        "-- =============================================================================",
        "-- Migração financeira — Planilha Base 15.06.2026 ClipEscola (Maria Cristina dos Santos)",
        "--",
        "-- Regras:",
        "--   • Identificador: nome + e-mail (ambos quando houver e-mail)",
        "--   • Não cria alunos; não cria matrículas/contratos novos",
        "--   • Vincula ao PRIMEIRO contrato (matrícula mais antiga do aluno)",
        "--   • Insere SOMENTE as linhas presentes na planilha (sem completar 1/N)",
        "--",
        "-- Ordem:",
        "--   1) Relatório de alunos NÃO encontrados",
        "--   2) Conferência: primeiro contrato que receberá o financeiro",
        "--   3) Migração: rode só o bloco BEGIN … COMMIT",
        "-- =============================================================================",
        "",
        "CREATE EXTENSION IF NOT EXISTS unaccent;",
        "",
        "-- =============================================================================",
        "-- 1) RELATÓRIO — alunos da planilha NÃO encontrados no sistema",
        "-- =============================================================================",
        "WITH csv_alunos AS (",
        "  SELECT * FROM (VALUES",
        ",\n".join(aluno_values),
        "  ) AS t(csv_nome, csv_email)",
        "),",
        "encontrados AS (",
        "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
        "    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name, s.email AS student_email",
        "  FROM csv_alunos c",
        "  JOIN students s ON " + student_match_sql("c"),
        "  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST",
        ")",
        "SELECT",
        "  c.csv_nome AS nome_planilha,",
        "  coalesce(c.csv_email, '') AS email_planilha,",
        "  e.student_id,",
        "  e.student_name AS nome_sistema,",
        "  e.student_email AS email_sistema,",
        "  CASE WHEN e.student_id IS NULL THEN 'NÃO ENCONTRADO' ELSE 'ENCONTRADO' END AS status",
        "FROM csv_alunos c",
        "LEFT JOIN encontrados e",
        "  ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email",
        "ORDER BY status DESC, c.csv_nome;",
        "",
        "-- Somente NÃO encontrados:",
        "SELECT nome_planilha, email_planilha",
        "FROM (",
        "  WITH csv_alunos AS (",
        "    SELECT * FROM (VALUES",
        ",\n".join(aluno_values),
        "    ) AS t(csv_nome, csv_email)",
        "  ),",
        "  encontrados AS (",
        "    SELECT DISTINCT ON (c.csv_nome, c.csv_email) c.csv_nome, c.csv_email, s.id AS student_id",
        "    FROM csv_alunos c",
        "    JOIN students s ON " + student_match_sql("c"),
        "    ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST",
        "  )",
        "  SELECT c.csv_nome AS nome_planilha, coalesce(c.csv_email, '') AS email_planilha, e.student_id",
        "  FROM csv_alunos c",
        "  LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email",
        ") sub WHERE student_id IS NULL ORDER BY nome_planilha;",
        "",
        "-- =============================================================================",
        "-- 2) CONFERÊNCIA — primeiro contrato (matrícula) que receberá o financeiro",
        "-- =============================================================================",
        "WITH csv_alunos AS (",
        "  SELECT * FROM (VALUES",
        ",\n".join(aluno_values),
        "  ) AS t(csv_nome, csv_email)",
        "),",
        "aluno AS (",
        "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
        "    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name",
        "  FROM csv_alunos c",
        "  JOIN students s ON " + student_match_sql("c"),
        "  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST",
        "),",
        "primeiro_contrato AS (",
        "  SELECT DISTINCT ON (a.csv_nome, a.csv_email)",
        "    a.csv_nome, a.csv_email, a.student_id, a.student_name,",
        "    e.id AS enrollment_id,",
        "    co.name AS curso,",
        "    t.name AS turma,",
        "    e.created_at AS matricula_desde",
        "  FROM aluno a",
        "  LEFT JOIN student_enrollments e ON e.student_id = a.student_id",
        "  LEFT JOIN courses co ON co.id = e.course_id",
        "  LEFT JOIN turmas t ON t.id = e.turma_id",
        "  ORDER BY a.csv_nome, a.csv_email, e.created_at ASC NULLS LAST",
        ")",
        "SELECT",
        "  c.csv_nome AS nome_planilha,",
        "  coalesce(c.csv_email, '') AS email_planilha,",
        "  p.student_name AS nome_sistema,",
        "  p.enrollment_id,",
        "  p.curso,",
        "  p.turma,",
        "  p.matricula_desde,",
        "  CASE",
        "    WHEN p.student_id IS NULL THEN 'PENDENTE — aluno não encontrado'",
        "    WHEN p.enrollment_id IS NULL THEN 'PENDENTE — sem matrícula/contrato'",
        "    ELSE 'OK — primeiro contrato'",
        "  END AS aviso",
        "FROM csv_alunos c",
        "LEFT JOIN primeiro_contrato p",
        "  ON p.csv_nome = c.csv_nome AND p.csv_email IS NOT DISTINCT FROM c.csv_email",
        "ORDER BY aviso DESC, c.csv_nome;",
        "",
        "-- =============================================================================",
        "-- 3) MIGRAÇÃO — selecione e execute APENAS da linha BEGIN até COMMIT",
        "-- =============================================================================",
        "BEGIN;",
        "",
        "CREATE TEMP TABLE mig_contrato (",
        "  csv_nome text NOT NULL,",
        "  csv_email text,",
        "  num_parcelas int NOT NULL,",
        "  data_vencimento date NOT NULL,",
        "  dia_vencimento_parcelas int NOT NULL,",
        "  valor_sem_desconto numeric(10,2) NOT NULL,",
        "  valor_com_desconto numeric(10,2) NOT NULL,",
        "  valor_matricula numeric(10,2),",
        "  data_inicio_prevista date,",
        "  linhas_planilha int NOT NULL",
        ");",
        "",
        "INSERT INTO mig_contrato (",
        "  csv_nome, csv_email, num_parcelas, data_vencimento, dia_vencimento_parcelas,",
        "  valor_sem_desconto, valor_com_desconto, valor_matricula, data_inicio_prevista, linhas_planilha",
        ") VALUES",
    ]

    contrato_inserts = []
    for c in contracts:
        contrato_inserts.append(
            f"  ({sql_str(c['nome'])}, {sql_str(c['email'] or None)}, {c['num_parcelas']}, "
            f"{sql_date(c['data_vencimento'])}, {c['dia_vencimento']}, "
            f"{c['valor_cheio']:.2f}, {c['valor_desc']:.2f}, "
            f"{'NULL' if c['valor_matricula'] is None else f'{c['valor_matricula']:.2f}'}, "
            f"{sql_date(c['data_inicio_prevista'])}, {c['parcelas_planilha']})"
        )
    lines.append(",\n".join(contrato_inserts) + ";")

    parcel_inserts = []
    for c in contracts:
        for p in c["parcelas"]:
            parcel_inserts.append(
                f"  ({sql_str(c['nome'])}, {sql_str(c['email'] or None)}, {p['parcela_sistema']}, "
                f"{p['parcela']}, {p['plano_total']}, {p['valor_cheio']:.2f}, {p['valor_desc']:.2f}, "
                f"{sql_date(p['vencimento'])}, {sql_date(p['data_pag'])}, {sql_str(p['status'])}, "
                f"{p['valor_pago']:.2f}, {sql_str(p['linha_tipo'])})"
            )

    lines.extend(
        [
            "",
            "CREATE TEMP TABLE mig_csv_parcelas (",
            "  csv_nome text NOT NULL,",
            "  csv_email text,",
            "  parcela_numero int NOT NULL,",
            "  parcela_planilha int,",
            "  plano_total int,",
            "  valor_cheio numeric(10,2) NOT NULL,",
            "  valor_desc numeric(10,2) NOT NULL,",
            "  data_vencimento date NOT NULL,",
            "  data_pagamento date,",
            "  status_csv text,",
            "  valor_pago numeric(10,2) NOT NULL,",
            "  linha_tipo text NOT NULL",
            ");",
            "",
            "INSERT INTO mig_csv_parcelas (",
            "  csv_nome, csv_email, parcela_numero, parcela_planilha, plano_total,",
            "  valor_cheio, valor_desc, data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo",
            ") VALUES",
            ",\n".join(parcel_inserts) + ";",
            "",
            "-- Remove duplicatas (mesmo aluno + mesmo nº parcela): prioriza plano maior",
            "CREATE TEMP TABLE mig_parcelas_unicas AS",
            "SELECT DISTINCT ON (csv_nome, csv_email, parcela_numero)",
            "  csv_nome, csv_email, parcela_numero, parcela_planilha, plano_total,",
            "  valor_cheio, valor_desc, data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo",
            "FROM mig_csv_parcelas",
            "ORDER BY csv_nome, csv_email, parcela_numero, plano_total DESC, data_vencimento DESC;",
            "",
            "CREATE TEMP TABLE mig_resolve AS",
            "WITH alunos_csv AS (",
            "  SELECT csv_nome, csv_email FROM mig_contrato",
            "),",
            "aluno_match AS (",
            "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
            "    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name",
            "  FROM alunos_csv c",
            "  JOIN students s ON " + student_match_sql("c"),
            "  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST",
            "),",
            "primeiro_contrato AS (",
            "  SELECT DISTINCT ON (a.csv_nome, a.csv_email)",
            "    a.csv_nome, a.csv_email, a.student_id, a.student_name, e.id AS enrollment_id",
            "  FROM aluno_match a",
            "  LEFT JOIN student_enrollments e ON e.student_id = a.student_id",
            "  ORDER BY a.csv_nome, a.csv_email, e.created_at ASC NULLS LAST",
            ")",
            "SELECT * FROM primeiro_contrato;",
            "",
            "-- Atualiza cabeçalho do PRIMEIRO contrato",
            "UPDATE student_enrollments e",
            "SET",
            "  num_parcelas = c.num_parcelas,",
            "  data_vencimento = c.data_vencimento,",
            "  dia_vencimento_parcelas = c.dia_vencimento_parcelas,",
            "  valor_sem_desconto = c.valor_sem_desconto,",
            "  valor_com_desconto = c.valor_com_desconto,",
            "  valor_matricula = coalesce(c.valor_matricula, e.valor_matricula),",
            "  data_inicio_prevista = coalesce(e.data_inicio_prevista, c.data_inicio_prevista),",
            "  updated_at = NOW()",
            "FROM mig_resolve r",
            "JOIN mig_contrato c",
            "  ON c.csv_nome = r.csv_nome AND c.csv_email IS NOT DISTINCT FROM r.csv_email",
            "WHERE e.id = r.enrollment_id",
            "  AND r.student_id IS NOT NULL",
            "  AND r.enrollment_id IS NOT NULL;",
            "",
            "-- Overrides: somente linhas da planilha",
            "INSERT INTO enrollment_parcela_overrides (",
            "  enrollment_id, parcela_numero, data_vencimento_override, valor_override,",
            "  valor_sem_desconto_override, motivo",
            ")",
            "SELECT",
            "  r.enrollment_id,",
            "  p.parcela_numero,",
            "  p.data_vencimento,",
            "  p.valor_desc,",
            "  p.valor_cheio,",
            "  'Migração ClipEscola Maria Cristina dos Santos — parcela ' || p.parcela_planilha || '/' || p.plano_total",
            "FROM mig_parcelas_unicas p",
            "JOIN mig_resolve r",
            "  ON r.csv_nome = p.csv_nome AND r.csv_email IS NOT DISTINCT FROM p.csv_email",
            "WHERE r.enrollment_id IS NOT NULL",
            "ON CONFLICT (enrollment_id, parcela_numero) DO UPDATE SET",
            "  data_vencimento_override = EXCLUDED.data_vencimento_override,",
            "  valor_override = EXCLUDED.valor_override,",
            "  valor_sem_desconto_override = EXCLUDED.valor_sem_desconto_override,",
            "  motivo = EXCLUDED.motivo;",
            "",
            "-- Baixas: somente linhas Recebido na planilha",
            "INSERT INTO student_finance_payments (",
            "  student_id, enrollment_id, parcela_numero, valor_parcela, valor_pago,",
            "  data_vencimento, data_pagamento",
            ")",
            "SELECT",
            "  r.student_id,",
            "  r.enrollment_id,",
            "  p.parcela_numero,",
            "  p.valor_desc,",
            "  p.valor_pago,",
            "  p.data_vencimento,",
            "  coalesce(p.data_pagamento, p.data_vencimento)",
            "FROM mig_parcelas_unicas p",
            "JOIN mig_resolve r",
            "  ON r.csv_nome = p.csv_nome AND r.csv_email IS NOT DISTINCT FROM p.csv_email",
            "WHERE r.enrollment_id IS NOT NULL",
            "  AND p.status_csv = 'Recebido'",
            "  AND p.valor_pago > 0",
            "ON CONFLICT (student_id, enrollment_id, parcela_numero) DO UPDATE SET",
            "  valor_parcela = EXCLUDED.valor_parcela,",
            "  valor_pago = EXCLUDED.valor_pago,",
            "  data_vencimento = EXCLUDED.data_vencimento,",
            "  data_pagamento = EXCLUDED.data_pagamento;",
            "",
            "-- Resultado da migração",
            "SELECT",
            "  c.csv_nome AS nome_planilha,",
            "  coalesce(c.csv_email, '') AS email_planilha,",
            "  r.student_name AS nome_sistema,",
            "  r.enrollment_id,",
            "  c.linhas_planilha AS parcelas_na_planilha,",
            "  c.num_parcelas AS num_parcelas_contrato,",
            "  CASE",
            "    WHEN r.student_id IS NULL THEN 'NÃO MIGRADO — aluno não encontrado'",
            "    WHEN r.enrollment_id IS NULL THEN 'NÃO MIGRADO — sem contrato/matrícula'",
            "    ELSE 'MIGRADO'",
            "  END AS status",
            "FROM mig_contrato c",
            "LEFT JOIN mig_resolve r",
            "  ON r.csv_nome = c.csv_nome AND r.csv_email IS NOT DISTINCT FROM c.csv_email",
            "ORDER BY status, c.csv_nome;",
            "",
            "COMMIT;",
            "",
        ]
    )

    gaps = [c for c in contracts if c["gaps"]]
    if gaps:
        lines.append("-- ATENÇÃO: parcelas não contíguas na planilha (conferir no financeiro):")
        for c in gaps:
            nums = sorted(
                {p["parcela"] for p in c["parcelas"] if p["linha_tipo"] == "mensal"}
            )
            lines.append(
                f"--   {c['nome']} | {c['email']}: parcelas {nums} (plano até {c['plano_total_max']})"
            )

    partial = [
        c
        for c in contracts
        if any(
            p["plano_total"] > 1 and p["plano_total"] > c["parcelas_planilha"]
            for p in c["parcelas"]
            if p["linha_tipo"] == "mensal"
        )
    ]
    if partial:
        lines.append("-- Planos 1/N incompletos (só linhas da planilha foram importadas):")
        for c in partial:
            mensal = [p for p in c["parcelas"] if p["linha_tipo"] == "mensal"]
            max_plano = max(p["plano_total"] for p in mensal)
            lines.append(
                f"--   {c['nome']}: {len(mensal)} linha(s) importadas de plano 1/{max_plano}"
            )

    dup_students = [c for c in contracts if c.get("dedupe_warnings")]
    if dup_students:
        lines.append("-- Duplicatas na planilha (mesma parcela em planos diferentes):")
        for c in dup_students:
            for w in c["dedupe_warnings"]:
                lines.append(f"--   {c['nome']}: {w}")
            if c["parcelas_planilha_raw"] != c["parcelas_planilha"]:
                lines.append(
                    f"--     {c['parcelas_planilha_raw']} linhas na planilha -> {c['parcelas_planilha']} importadas"
                )

    OUT_SQL.write_text("\n".join(lines), encoding="utf-8")
    return contracts


def main():
    rows = load_rows()
    contracts = build_student_contracts(rows)
    generate_sql(contracts)

    from collections import Counter
    status_counts = Counter(r["status"] for r in rows)
    students = len(contracts)
    parcelas = len(rows)

    print(f"Linhas CSV (parcelas): {parcelas}")
    print(f"Alunos únicos: {students}")
    print(f"Status: {dict(status_counts)}")
    print(f"SQL: {OUT_SQL}")

    partial = sum(
        1
        for c in contracts
        if any(
            p["linha_tipo"] == "mensal"
            and p["plano_total"]
            > len([x for x in c["parcelas"] if x["linha_tipo"] == "mensal"])
            for p in c["parcelas"]
        )
    )
    print(f"Alunos com plano 1/N incompleto: {partial}")
    print(f"Alunos com parcelas não contíguas: {sum(1 for c in contracts if c['gaps'])}")
    print(f"Alunos com duplicatas deduplicadas: {sum(1 for c in contracts if c.get('dedupe_warnings'))}")


if __name__ == "__main__":
    main()
