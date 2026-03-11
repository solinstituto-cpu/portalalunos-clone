#!/usr/bin/env node
/**
 * Gera SQL de migração de alunos a partir de um CSV.
 *
 * Colunas esperadas: Nome, E-mail, CPF, Data de Nascimento, Telefone Móvel,
 * CPF/CNPJ Responsáveis, Endereço, Status
 *
 * Mapeamento CSV → users e students (os mesmos dados vão certinho nas duas tabelas):
 *   CSV "Nome"           → users.name, students.name
 *   CSV "E-mail"        → users.email, students.email
 *   CSV "Telefone Móvel"→ users.phone, students.phone
 *   CSV "CPF"           → users.cpf, students.cpf  (senha em users = CPF só números)
 *   CSV "Data Nasc."    → users.birth_date, students.birth_date
 *   CSV "Endereço"      → users.address, students.address
 *   CSV "Status" (Ativo)→ users.status, students.status (normalizado para 'active')
 *   + users e students: materials_access = TRUE, materials_block_message = NULL (todos com acesso a materiais)
 *   + users: role='student'; students: course_id, turma_id, course_ids, turma_ids,
 *     enrollments_extra, enrollment_date
 *
 * Uso:
 *   node scripts/migrate-alunos-csv-to-sql.js planilha.csv > migracao-alunos.sql
 *   node scripts/migrate-alunos-csv-to-sql.js planilha.csv --course-id UUID --turma-id UUID > migracao-alunos.sql
 *
 * Senha inicial de todos: Sol2026!
 * Role: student (exibido como "aluno" no portal).
 */

import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Senha de cada aluno = CPF apenas números (gerado no SQL por linha)
const BATCH_SIZE = 200;

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((c === ',' || c === '\n') && !inQuotes) {
      result.push(current.trim());
      current = '';
      if (c === '\n') break;
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

function onlyDigits(s) {
  return (s || '').replace(/\D/g, '');
}

function parseDateBR(str) {
  if (!str || !str.trim()) return null;
  const t = str.trim();
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return null;
  let d = parseInt(m[1], 10);
  let month = parseInt(m[2], 10);
  let y = parseInt(m[3], 10);
  if (y < 100) y += 2000;
  if (d >= 1 && d <= 31 && month >= 1 && month <= 12 && y >= 1900 && y <= 2100) {
    return `${y}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return null;
}

function escapeSql(str) {
  if (str == null || str === '') return 'NULL';
  return "'" + String(str).replace(/'/g, "''").replace(/\\/g, '\\\\') + "'";
}

function normalizeRow(raw, index) {
  const nome = (raw[0] || '').trim();
  let email = (raw[1] || '').trim();
  const cpf = (raw[2] || '').trim();
  const dataNasc = parseDateBR((raw[3] || '').trim());
  const telefone = (raw[4] || '').trim().slice(0, 20);
  const endereco = (raw[6] || '').trim();
  const status = (raw[7] || '').toLowerCase().includes('ativo') ? 'active' : 'active';

  if (!nome) return null;

  const cpfDigits = onlyDigits(cpf);
  if (!email && !cpfDigits) return null;
  if (!email && cpfDigits) {
    email = `cpf_${cpfDigits}@migracao.sol.local`;
  }

  return {
    nome,
    email: email.slice(0, 255),
    cpf: cpf.slice(0, 14) || null,
    dataNasc,
    telefone: telefone || null,
    endereco: endereco || null,
    status,
  };
}

async function readCSV(filePath) {
  const lines = [];
  const rl = createInterface({
    input: createReadStream(filePath, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    lines.push(line);
  }
  return lines;
}

function generateSQL(rows, courseId, turmaId) {
  const courseIdSql = courseId ? escapeSql(courseId) : 'NULL';
  const turmaIdSql = turmaId ? escapeSql(turmaId) : 'NULL';
  const courseIdsSql = courseId ? `ARRAY[${escapeSql(courseId)}]::uuid[]` : `'{}'`;
  const turmaIdsSql = turmaId ? `ARRAY[${escapeSql(turmaId)}]::uuid[]` : `'{}'`;
  const enrollExtraSql = courseId && turmaId
    ? `jsonb_build_array(jsonb_build_object('disciplina_ids', ARRAY[]::text[]))`
    : `'[]'::jsonb`;

  const out = [];
  out.push('-- Migração de alunos a partir do CSV');
  out.push('-- Senha inicial de cada aluno: CPF (apenas os números)');
  out.push('-- Execute no SQL Editor do Supabase.');
  out.push('');
  out.push('CREATE TEMP TABLE IF NOT EXISTS _mig_alunos (');
  out.push('  nome text, email text, cpf text, data_nasc text, telefone text, endereco text, status text');
  out.push(');');
  out.push('');

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const values = batch
      .map((r) => {
        const dn = r.dataNasc ? escapeSql(r.dataNasc) : 'NULL';
        return `(${escapeSql(r.nome)}, ${escapeSql(r.email)}, ${r.cpf ? escapeSql(r.cpf) : 'NULL'}, ${dn}, ${r.telefone ? escapeSql(r.telefone) : 'NULL'}, ${r.endereco ? escapeSql(r.endereco) : 'NULL'}, ${escapeSql(r.status)})`;
      })
      .join(',\n  ');
    out.push('INSERT INTO _mig_alunos (nome, email, cpf, data_nasc, telefone, endereco, status) VALUES');
    out.push('  ' + values);
    out.push(';');
    out.push('');
  }

  out.push('DO $$');
  out.push('DECLARE');
  out.push('  r record;');
  out.push('  v_user_id uuid;');
  out.push('  v_course_id uuid := ' + courseIdSql + ';');
  out.push('  v_turma_id uuid := ' + turmaIdSql + ';');
  out.push('  v_course_ids uuid[] := ' + courseIdsSql + ';');
  out.push('  v_turma_ids uuid[] := ' + turmaIdsSql + ';');
  out.push('  v_enroll_extra jsonb := ' + enrollExtraSql + ';');
  out.push('BEGIN');
  out.push('  FOR r IN SELECT nome, email, cpf, data_nasc, telefone, endereco, status FROM _mig_alunos');
  out.push('  LOOP');
  out.push('    v_user_id := NULL;');
  out.push('    -- users: mesmo e-mail não insere de novo; senha = CPF só números; materials_access = TRUE');
  out.push("    INSERT INTO users (email, name, password, role, status, phone, cpf, birth_date, address, materials_access, materials_block_message)");
  out.push("    SELECT r.email, r.nome, regexp_replace(TRIM(COALESCE(r.cpf, '')), '[^0-9]', '', 'g'), 'student', COALESCE(NULLIF(TRIM(r.status), ''), 'active'), NULLIF(TRIM(r.telefone), ''), NULLIF(TRIM(r.cpf), ''), NULLIF(TRIM(r.data_nasc), '')::date, NULLIF(TRIM(r.endereco), ''), TRUE, NULL");
  out.push('    WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = r.email)');
  out.push('    RETURNING id INTO v_user_id;');
  out.push('');
  out.push('    IF v_user_id IS NULL THEN');
  out.push('      SELECT id INTO v_user_id FROM users WHERE email = r.email LIMIT 1;');
  out.push('    END IF;');
  out.push('    UPDATE users SET materials_access = TRUE, materials_block_message = NULL WHERE id = v_user_id;');
  out.push('');
  out.push('    -- students: id = user_id = users.id; mesmos name, email, phone, cpf, birth_date, address, status; materials_access = TRUE. Status em students: ativo/inativo (constraint do banco)');
  out.push("    INSERT INTO students (id, user_id, name, email, phone, cpf, birth_date, address, course_id, turma_id, course_ids, turma_ids, enrollments_extra, status, enrollment_date, materials_access, materials_block_message)");
  out.push("    VALUES (v_user_id, v_user_id, r.nome, r.email, NULLIF(TRIM(r.telefone), ''), NULLIF(TRIM(r.cpf), ''), NULLIF(TRIM(r.data_nasc), '')::date, NULLIF(TRIM(r.endereco), ''),");
  out.push("            v_course_id, v_turma_id, v_course_ids, v_turma_ids, v_enroll_extra, CASE WHEN COALESCE(NULLIF(TRIM(r.status), ''), 'active') IN ('active', 'ativo') THEN 'ativo' ELSE 'inativo' END, CURRENT_DATE, TRUE, NULL)");
  out.push('    ON CONFLICT (id) DO UPDATE SET');
  out.push('      name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone, cpf = EXCLUDED.cpf,');
  out.push('      birth_date = EXCLUDED.birth_date, address = EXCLUDED.address,');
  out.push('      course_id = COALESCE(EXCLUDED.course_id, students.course_id),');
  out.push('      turma_id = COALESCE(EXCLUDED.turma_id, students.turma_id),');
  out.push("      course_ids = CASE WHEN EXCLUDED.course_ids <> '{}' THEN EXCLUDED.course_ids ELSE students.course_ids END,");
  out.push("      turma_ids = CASE WHEN EXCLUDED.turma_ids <> '{}' THEN EXCLUDED.turma_ids ELSE students.turma_ids END,");
  out.push("      enrollments_extra = CASE WHEN EXCLUDED.enrollments_extra <> '[]'::jsonb THEN EXCLUDED.enrollments_extra ELSE students.enrollments_extra END,");
  out.push('      status = EXCLUDED.status, materials_access = EXCLUDED.materials_access, materials_block_message = EXCLUDED.materials_block_message;');
  out.push('  END LOOP;');
  out.push('END $$;');
  out.push('');
  out.push('-- Fim da migração.');

  return out.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  let filePath = null;
  let courseId = null;
  let turmaId = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--course-id' && args[i + 1]) {
      courseId = args[++i];
    } else if (args[i] === '--turma-id' && args[i + 1]) {
      turmaId = args[++i];
    } else if (!args[i].startsWith('--')) {
      filePath = resolve(process.cwd(), args[i]);
    }
  }

  if (!filePath) {
    console.error('Uso: node migrate-alunos-csv-to-sql.js <planilha.csv> [--course-id UUID] [--turma-id UUID]');
    console.error('Exemplo: node scripts/migrate-alunos-csv-to-sql.js alunos.csv > migracao.sql');
    process.exit(1);
  }

  const lines = await readCSV(filePath);
  if (lines.length < 2) {
    console.error('Arquivo CSV precisa ter cabeçalho e ao menos uma linha.');
    process.exit(1);
  }

  const header = parseCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const raw = parseCSVLine(lines[i]);
    if (raw.length < 8) continue;
    const r = normalizeRow(raw, i);
    if (r) rows.push(r);
  }

  console.error(`Linhas processadas: ${rows.length} (de ${lines.length - 1} linhas de dados).`);
  const sql = generateSQL(rows, courseId, turmaId);
  console.log(sql);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
