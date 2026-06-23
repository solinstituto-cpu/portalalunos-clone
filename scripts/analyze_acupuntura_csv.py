#!/usr/bin/env python3
"""Analisa CSV financeiro Acupuntura 3ªM e gera SQL de migração."""
import csv
import re
import json
from collections import defaultdict
from pathlib import Path

CSV_PATH = Path(
    r"c:\Users\User\Downloads\Teste Importação. Acupuntura 3ªM 1º Ano - Teste Importação. Acupuntura 3ªM 1º Ano.csv"
)
OUT_SQL = Path(__file__).resolve().parent.parent / "supabase-migracao-financeiro-acupuntura-3m-1ano.sql"

def parse_money(s: str) -> float:
    if not s:
        return 0.0
    s = s.replace("R$", "").strip().strip('"')
    s = s.replace(".", "").replace(",", ".")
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


def load_rows():
    rows = []
    with CSV_PATH.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            plan = r["Parcela / Plano"].strip()
            m = re.match(r"(\d+)\s*/\s*(\d+)", plan)
            if not m:
                continue
            parcela_num, total = int(m.group(1)), int(m.group(2))
            rows.append(
                {
                    "nome": r["Aluno / Responsável"].strip(),
                    "celular": r["Celular Responsável"].strip(),
                    "email": (r["Email Responsável"] or "").strip().lower(),
                    "parcela": parcela_num,
                    "total": total,
                    "valor_cheio": parse_money(r["Valor (R$) Parcela Cheia"]),
                    "desconto_pct": parse_pct(r["Desconto (%)"]),
                    "valor_desc": parse_money(r["Valor (R$) Parcela com desconto"]),
                    "vencimento": parse_date(r["Vencimento"]),
                    "data_pag": parse_date(r["Data de Pagamento"]),
                    "status": r["Status"].strip(),
                    "valor_pago": parse_money(r["Valor Pago (R$)"]),
                }
            )
    return rows


def group_students(rows):
    students = defaultdict(lambda: defaultdict(list))
    for r in rows:
        key = (r["nome"], r["email"])
        if r["total"] == 1:
            plan_key = ("taxa", round(r["valor_cheio"], 2), round(r["desconto_pct"], 2))
        else:
            plan_key = ("mensal", r["total"])
        students[key][plan_key].append(r)
    return students


def pick_main_and_taxa(plans: dict):
    taxa_rows = []
    mensal_plans = []
    for pk, parcels in plans.items():
        kind = pk[0]
        if kind == "taxa":
            total = 1
            desc_pct = pk[2]
        else:
            total = pk[1]
            desc_pct = None
        parcels_sorted = sorted(parcels, key=lambda x: x["parcela"])
        cheios = [round(p["valor_cheio"], 2) for p in parcels_sorted if p["parcela"] > 1]
        if not cheios:
            cheios = [round(p["valor_cheio"], 2) for p in parcels_sorted]
        cheio = max(set(cheios), key=cheios.count)
        descs = [
            p["valor_desc"]
            for p in parcels_sorted
            if round(p["valor_cheio"], 2) == cheio or p["parcela"] > 1
        ]
        valor_desc = descs[0] if descs else parcels_sorted[-1]["valor_desc"]
        if desc_pct is None:
            desc_pct = parcels_sorted[-1]["desconto_pct"]
        entry = {
            "total": total,
            "valor_cheio": cheio,
            "desconto_pct": desc_pct,
            "valor_desc": valor_desc,
            "parcelas": parcels_sorted,
        }
        if total == 1:
            taxa_rows.append(entry)
        else:
            mensal_plans.append(entry)
    main = max(mensal_plans, key=lambda p: (p["total"], len(p["parcelas"]))) if mensal_plans else None
    taxa = taxa_rows[0] if taxa_rows else None
    extra_plans = [p for p in mensal_plans if main and p is not main]
    return main, taxa, extra_plans


def dia_vencimento(data_iso: str) -> int:
    return int(data_iso.split("-")[2])


def sql_date(d: str | None) -> str:
    return "NULL" if not d else f"{sql_str(d)}::date"


def build_staging_from_student_data(student_data):
    parcel_rows = []
    contrato_rows = []
    for s in student_data:
        nome, email = s["nome"], s["email"]
        main = s["main"]
        taxa = s["taxa"]
        primeira = main["parcelas"][0]["vencimento"]
        dia = dia_vencimento(primeira) if primeira else 10
        valor_matricula = taxa["parcelas"][0]["valor_desc"] if taxa else None
        taxa_venc = taxa["parcelas"][0]["vencimento"] if taxa else None
        contrato_rows.append(
            f"  ({sql_str(nome)}, {sql_str(email or None)}, {main['total']}, {sql_date(primeira)}, {dia}, "
            f"{main['valor_cheio']:.2f}, {main['valor_desc']:.2f}, "
            f"{'NULL' if valor_matricula is None else f'{valor_matricula:.2f}'}, {sql_date(taxa_venc)})"
        )
        for p in main["parcelas"]:
            parcel_rows.append(
                f"  ({sql_str(nome)}, {sql_str(email or None)}, {p['parcela']}, {main['total']}, "
                f"{p['valor_cheio']:.2f}, {p['valor_desc']:.2f}, {sql_date(p['vencimento'])}, "
                f"{sql_date(p['data_pag'])}, {sql_str(p['status'])}, {p['valor_pago']:.2f}, 'mensal')"
            )
        if taxa:
            p0 = taxa["parcelas"][0]
            parcel_rows.append(
                f"  ({sql_str(nome)}, {sql_str(email or None)}, 0, 1, "
                f"{p0['valor_cheio']:.2f}, {p0['valor_desc']:.2f}, {sql_date(p0['vencimento'])}, "
                f"{sql_date(p0['data_pag'])}, {sql_str(p0['status'])}, {p0['valor_pago']:.2f}, 'taxa')"
            )
    return contrato_rows, parcel_rows


def student_match_sql(alias_csv: str = "c") -> str:
    c = alias_csv
    return f"""(
    ({c}.csv_email IS NOT NULL AND {c}.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = {c}.csv_email)
    OR ({c}.csv_email IS NOT NULL AND {c}.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = {c}.csv_email)
    OR unaccent(lower(s.name)) = unaccent(lower({c}.csv_nome))
  )"""


def generate_sql(students):
    lines = [
        "-- Extensão para comparar nomes sem acento (rode uma vez se necessário)",
        "CREATE EXTENSION IF NOT EXISTS unaccent;",
        "",
        "-- =============================================================================",
        "-- Migração financeira — CSV parcelas (sem turma na planilha)",
        "--",
        "-- Match: nome + e-mail do aluno (ou responsável financeiro).",
        "-- Matrícula: qualquer student_enrollments do aluno (prioriza sem financeiro).",
        "--",
        "-- 1) CONFERÊNCIA — alunos não encontrados",
        "-- 2) CONFERÊNCIA — qual matrícula será usada",
        "-- 3) MIGRAÇÃO — bloco BEGIN…COMMIT (rode só este bloco para migrar)",
        "-- =============================================================================",
        "",
        "-- =============================================================================",
        "-- CONFERÊNCIA: alunos do CSV não encontrados no sistema",
        "-- (match por e-mail do aluno, e-mail do responsável financeiro ou nome similar)",
        "-- =============================================================================",
        "WITH csv_alunos AS (",
        "  SELECT * FROM (VALUES",
    ]

    student_data = []
    for (nome, email), plans in sorted(students.items(), key=lambda x: x[0][0]):
        main, taxa, extra = pick_main_and_taxa(plans)
        if not main:
            continue
        student_data.append(
            {
                "nome": nome,
                "email": email,
                "main": main,
                "taxa": taxa,
                "extra": extra,
            }
        )

    value_rows = []
    for s in student_data:
        value_rows.append(f"    ({sql_str(s['nome'])}, {sql_str(s['email'] or None)})")
    lines.append(",\n".join(value_rows))
    lines.extend(
        [
            "  ) AS t(csv_nome, csv_email)",
            "),",
            "encontrados AS (",
            "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
            "    c.csv_nome,",
            "    c.csv_email,",
            "    s.id AS student_id,",
            "    s.name AS student_name,",
            "    s.email AS student_email,",
            "    CASE",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 'email_aluno'",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 'email_resp_financeiro'",
            "      WHEN s.name ILIKE '%' || split_part(c.csv_nome, ' ', 1) || '%' THEN 'nome_parcial'",
            "      ELSE 'outro'",
            "    END AS match_tipo",
            "  FROM csv_alunos c",
            "  JOIN students s ON (",
            "    (c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)",
            "    OR (c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)",
            "    OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))",
            "    OR s.name ILIKE '%' || split_part(c.csv_nome, ' ', 1) || '%' AND s.name ILIKE '%' || split_part(c.csv_nome, ' ', array_length(string_to_array(trim(c.csv_nome), ' '), 1)) || '%'",
            "  )",
            "  ORDER BY c.csv_nome, c.csv_email,",
            "    CASE",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1",
            "      WHEN unaccent(lower(s.name)) = unaccent(lower(c.csv_nome)) THEN 2",
            "      ELSE 3",
            "    END",
            ")",
            "SELECT",
            "  c.csv_nome AS nome_planilha,",
            "  c.csv_email AS email_planilha,",
            "  e.student_id,",
            "  e.student_name AS nome_sistema,",
            "  e.student_email AS email_sistema,",
            "  e.match_tipo,",
            "  CASE WHEN e.student_id IS NULL THEN 'PENDENTE — não encontrado' ELSE 'OK' END AS status",
            "FROM csv_alunos c",
            "LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email",
            "ORDER BY status DESC, c.csv_nome;",
            "",
            "-- Somente pendentes (não encontrados no sistema):",
            "SELECT nome_planilha, email_planilha, status",
            "FROM (",
            "  WITH csv_alunos AS (",
            "    SELECT * FROM (VALUES",
        ]
    )
    lines.append(",\n".join(value_rows))
    lines.extend(
        [
            "    ) AS t(csv_nome, csv_email)",
            "  ),",
            "  encontrados AS (",
            "    SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
            "      c.csv_nome, c.csv_email, s.id AS student_id",
            "    FROM csv_alunos c",
            "    JOIN students s ON (",
            "      (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)",
            "      OR (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)",
            "      OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))",
            "    )",
            "    ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST",
            "  )",
            "  SELECT",
            "    c.csv_nome AS nome_planilha,",
            "    coalesce(c.csv_email, '') AS email_planilha,",
            "    CASE WHEN e.student_id IS NULL THEN 'PENDENTE' ELSE 'OK' END AS status",
            "  FROM csv_alunos c",
            "  LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email",
            ") sub",
            "WHERE status = 'PENDENTE'",
            "ORDER BY nome_planilha;",
            "",
            "-- =============================================================================",
            "-- CONFERÊNCIA: qual matrícula receberá o financeiro (por aluno da planilha)",
            "-- =============================================================================",
            "WITH csv_alunos AS (",
            "  SELECT * FROM (VALUES",
        ]
    )
    lines.append(",\n".join(value_rows))
    lines.extend(
        [
            "  ) AS t(csv_nome, csv_email)",
            "),",
            "aluno AS (",
            "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
            "    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name",
            "  FROM csv_alunos c",
            "  JOIN students s ON (",
            "    (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)",
            "    OR (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)",
            "    OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))",
            "  )",
            "  ORDER BY c.csv_nome, c.csv_email,",
            "    CASE",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0",
            "      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1",
            "      ELSE 2",
            "    END,",
            "    s.created_at NULLS LAST",
            "),",
            "matricula_escolhida AS (",
            "  SELECT DISTINCT ON (a.csv_nome, a.csv_email)",
            "    a.csv_nome, a.csv_email, a.student_id, a.student_name,",
            "    e.id AS enrollment_id,",
            "    c.name AS curso,",
            "    t.name AS turma,",
            "    e.num_parcelas, e.data_vencimento,",
            "    CASE",
            "      WHEN coalesce(e.num_parcelas, 0) = 0",
            "       AND e.data_vencimento IS NULL",
            "       AND coalesce(e.valor_sem_desconto, 0) = 0",
            "       AND coalesce(e.valor_com_desconto, 0) = 0",
            "      THEN 'sem financeiro (prioridade)'",
            "      ELSE 'já tinha financeiro (fallback)'",
            "    END AS motivo_escolha",
            "  FROM aluno a",
            "  JOIN student_enrollments e ON e.student_id = a.student_id",
            "  LEFT JOIN courses c ON c.id = e.course_id",
            "  LEFT JOIN turmas t ON t.id = e.turma_id",
            "  ORDER BY a.csv_nome, a.csv_email,",
            "    CASE",
            "      WHEN coalesce(e.num_parcelas, 0) = 0",
            "       AND e.data_vencimento IS NULL",
            "       AND coalesce(e.valor_sem_desconto, 0) = 0",
            "       AND coalesce(e.valor_com_desconto, 0) = 0",
            "      THEN 0 ELSE 1",
            "    END,",
            "    e.created_at NULLS LAST",
            "),",
            "qtd_matriculas AS (",
            "  SELECT a.student_id, count(*)::int AS total_matriculas",
            "  FROM aluno a",
            "  JOIN student_enrollments e ON e.student_id = a.student_id",
            "  GROUP BY a.student_id",
            ")",
            "SELECT",
            "  c.csv_nome AS nome_planilha,",
            "  coalesce(c.csv_email, '') AS email_planilha,",
            "  m.student_name AS nome_sistema,",
            "  m.enrollment_id,",
            "  m.curso,",
            "  m.turma,",
            "  m.motivo_escolha,",
            "  q.total_matriculas,",
            "  CASE",
            "    WHEN m.enrollment_id IS NULL THEN 'SEM MATRÍCULA'",
            "    WHEN q.total_matriculas > 1 THEN 'ATENÇÃO — várias matrículas'",
            "    ELSE 'OK'",
            "  END AS aviso",
            "FROM csv_alunos c",
            "LEFT JOIN matricula_escolhida m ON m.csv_nome = c.csv_nome AND m.csv_email IS NOT DISTINCT FROM c.csv_email",
            "LEFT JOIN qtd_matriculas q ON q.student_id = m.student_id",
            "ORDER BY aviso DESC, c.csv_nome;",
            "",
        ]
    )

    contrato_rows, parcel_rows = build_staging_from_student_data(student_data)

    lines.extend(
        [
            "-- =============================================================================",
            "-- MIGRAÇÃO (SQL puro — selecione e rode APENAS da linha BEGIN até COMMIT)",
            "-- Não use bloco DO $$: o Supabase quebra em ; e causa erro v_student_id.",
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
            "  data_inicio_prevista date",
            ");",
            "",
            "INSERT INTO mig_contrato (",
            "  csv_nome, csv_email, num_parcelas, data_vencimento, dia_vencimento_parcelas,",
            "  valor_sem_desconto, valor_com_desconto, valor_matricula, data_inicio_prevista",
            ") VALUES",
        ]
    )
    lines.append(",\n".join(contrato_rows) + ";")
    lines.extend(
        [
            "",
            "CREATE TEMP TABLE mig_csv_parcelas (",
            "  csv_nome text NOT NULL,",
            "  csv_email text,",
            "  parcela_numero int NOT NULL,",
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
            "  csv_nome, csv_email, parcela_numero, plano_total, valor_cheio, valor_desc,",
            "  data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo",
            ") VALUES",
        ]
    )
    lines.append(",\n".join(parcel_rows) + ";")
    lines.extend(
        [
            "",
            "CREATE TEMP TABLE mig_resolve AS",
            "WITH alunos_csv AS (",
            "  SELECT csv_nome, csv_email FROM mig_contrato",
            "),",
            "aluno_match AS (",
            "  SELECT DISTINCT ON (c.csv_nome, c.csv_email)",
            "    c.csv_nome,",
            "    c.csv_email,",
            "    s.id AS student_id,",
            "    s.name AS student_name",
            "  FROM alunos_csv c",
            "  JOIN students s ON " + student_match_sql("c"),
            "  ORDER BY c.csv_nome, c.csv_email,",
            "    CASE",
            "      WHEN c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0",
            "      WHEN c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1",
            "      ELSE 2",
            "    END,",
            "    s.created_at NULLS LAST",
            "),",
            "enrollment_pick AS (",
            "  SELECT DISTINCT ON (a.csv_nome, a.csv_email)",
            "    a.csv_nome,",
            "    a.csv_email,",
            "    a.student_id,",
            "    a.student_name,",
            "    e.id AS enrollment_id",
            "  FROM aluno_match a",
            "  LEFT JOIN student_enrollments e ON e.student_id = a.student_id",
            "  ORDER BY a.csv_nome, a.csv_email,",
            "    CASE",
            "      WHEN coalesce(e.num_parcelas, 0) = 0",
            "       AND e.data_vencimento IS NULL",
            "       AND coalesce(e.valor_sem_desconto, 0) = 0",
            "       AND coalesce(e.valor_com_desconto, 0) = 0",
            "      THEN 0 ELSE 1",
            "    END,",
            "    e.created_at NULLS LAST",
            ")",
            "SELECT * FROM enrollment_pick;",
            "",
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
            "  ON c.csv_nome = r.csv_nome",
            " AND c.csv_email IS NOT DISTINCT FROM r.csv_email",
            "WHERE e.id = r.enrollment_id;",
            "",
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
            "  'Migração CSV parcelas'",
            "FROM mig_csv_parcelas p",
            "JOIN mig_resolve r",
            "  ON r.csv_nome = p.csv_nome",
            " AND r.csv_email IS NOT DISTINCT FROM p.csv_email",
            "ON CONFLICT (enrollment_id, parcela_numero) DO UPDATE SET",
            "  data_vencimento_override = EXCLUDED.data_vencimento_override,",
            "  valor_override = EXCLUDED.valor_override,",
            "  valor_sem_desconto_override = EXCLUDED.valor_sem_desconto_override,",
            "  motivo = EXCLUDED.motivo;",
            "",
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
            "FROM mig_csv_parcelas p",
            "JOIN mig_resolve r",
            "  ON r.csv_nome = p.csv_nome",
            " AND r.csv_email IS NOT DISTINCT FROM p.csv_email",
            "WHERE p.status_csv = 'Recebido'",
            "  AND p.valor_pago > 0",
            "ON CONFLICT (student_id, enrollment_id, parcela_numero) DO UPDATE SET",
            "  valor_parcela = EXCLUDED.valor_parcela,",
            "  valor_pago = EXCLUDED.valor_pago,",
            "  data_vencimento = EXCLUDED.data_vencimento,",
            "  data_pagamento = EXCLUDED.data_pagamento;",
            "",
            "SELECT",
            "  c.csv_nome AS nome_planilha,",
            "  coalesce(c.csv_email, '') AS email_planilha,",
            "  r.student_name AS nome_sistema,",
            "  r.enrollment_id,",
            "  CASE",
            "    WHEN r.student_id IS NULL THEN 'PENDENTE — aluno não encontrado'",
            "    WHEN r.enrollment_id IS NULL THEN 'PENDENTE — sem matrícula'",
            "    ELSE 'MIGRADO'",
            "  END AS status",
            "FROM mig_contrato c",
            "LEFT JOIN mig_resolve r",
            "  ON r.csv_nome = c.csv_nome",
            " AND r.csv_email IS NOT DISTINCT FROM c.csv_email",
            "ORDER BY status, c.csv_nome;",
            "",
            "COMMIT;",
            "",
        ]
    )

    for s in student_data:
        if s["extra"]:
            for ep in s["extra"]:
                lines.append(
                    f"-- ATENÇÃO manual: {s['nome']} tem plano extra {ep['total']}x na planilha (renegociação)."
                )

    OUT_SQL.write_text("\n".join(lines), encoding="utf-8")
    return student_data, OUT_SQL


def main():
    rows = load_rows()
    students = group_students(rows)
    print("=== RESUMO CSV ===")
    print(f"Total linhas parcelas: {len(rows)}")
    print(f"Alunos únicos: {len(students)}")

    status_counts = defaultdict(int)
    for r in rows:
        status_counts[r["status"]] += 1
    print("Status:", dict(status_counts))

    sem_email = [(n, e) for (n, e) in students if not e]
    print(f"\nSem e-mail ({len(sem_email)}):")
    for n, _ in sem_email:
        print(f"  - {n}")

    multi = []
    extra_warnings = []
    for (nome, email), plans in students.items():
        main, taxa, extra = pick_main_and_taxa(plans)
        if len(plans) > 1:
            multi.append((nome, email, main, taxa, extra))
        if extra:
            extra_warnings.append((nome, extra))

    print(f"\nAlunos com múltiplos planos na planilha: {len(multi)}")
    for nome, email, main, taxa, extra in multi:
        print(f"  {nome} ({email or 'sem email'})")
        if taxa:
            t = taxa["parcelas"][0]
            print(f"    Taxa/avulso 1/1: R$ {t['valor_desc']:.2f} venc {t['vencimento']}")
        if main:
            print(
                f"    Mensalidades {main['total']}x: cheio R$ {main['valor_cheio']:.2f} c/ desc R$ {main['valor_desc']:.2f}"
            )
        for ep in extra:
            print(f"    EXTRA {ep['total']}x R$ {ep['valor_desc']:.2f} — revisar manualmente")

    student_data, out_path = generate_sql(students)
    print(f"\nSQL gerado: {out_path}")
    print(f"Alunos com contrato mensal na migração: {len(student_data)}")


if __name__ == "__main__":
    main()
