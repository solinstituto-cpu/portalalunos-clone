/**
 * Gera SQL para atualizar disciplinas.description (conteúdo programático)
 * a partir de um arquivo de texto.
 *
 * Formato do arquivo (ex: conteudo-programatico.txt):
 *   Nome da Disciplina 1
 *   ---
 *   Linha 1 do conteúdo programático...
 *   Linha 2 do conteúdo...
 *   ---
 *   Nome da Disciplina 2
 *   ---
 *   Conteúdo da disciplina 2...
 *   ---
 *
 * Uso: node scripts/word-conteudo-to-sql.js conteudo-programatico.txt
 * Saída: SQL no console (redirecione para arquivo se quiser: ... > update.sql)
 */

const fs = require('fs');
const path = require('path');

function escapeSql(str) {
  if (str == null) return '';
  return String(str).replace(/'/g, "''");
}

const inputFile = process.argv[2] || 'conteudo-programatico.txt';
const fullPath = path.isAbsolute(inputFile) ? inputFile : path.join(process.cwd(), inputFile);

if (!fs.existsSync(fullPath)) {
  console.error('Uso: node word-conteudo-to-sql.js <arquivo.txt>');
  console.error('Arquivo não encontrado:', fullPath);
  console.error('');
  console.error('Crie um arquivo de texto com o formato:');
  console.error('  Nome da Disciplina');
  console.error('  ---');
  console.error('  Conteúdo programático (várias linhas)...');
  console.error('  ---');
  console.error('  Outra Disciplina');
  console.error('  ---');
  console.error('  Conteúdo...');
  process.exit(1);
}

const content = fs.readFileSync(fullPath, 'utf8');
const blocks = content.split(/\n---\s*\n/).map(b => b.trim()).filter(Boolean);

const statements = [];
for (let i = 0; i < blocks.length; i += 2) {
  const name = blocks[i];
  const description = blocks[i + 1] ? blocks[i + 1].trim() : '';
  if (!name) continue;
  const descEscaped = escapeSql(description);
  statements.push(
    `UPDATE disciplinas SET description = '${descEscaped}' WHERE name = '${escapeSql(name)}';`
  );
}

console.log('-- Gerado por word-conteudo-to-sql.js');
console.log('-- Execute no SQL Editor do Supabase.');
console.log('');
statements.forEach(s => console.log(s));
console.log('');
console.log('-- Total:', statements.length, 'disciplina(s).');
