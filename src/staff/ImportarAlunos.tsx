import { useState } from 'react';
import { parseImportText, runImport, type ImportResult } from './importarAlunosService';

const EXEMPLO = `SENHA	CURSO	TURMA	TURNO	ANO	INICIO	TERMINO	DISCIPLINAS	MAX ALUNOS	STATUS
365.583.088-27	Acupuntura	3ªM - Acupuntura - 1ºano	Manhã	2026	28/10/2025	28/10/2026	Apresentação do Curso; Auriculoterapia	35	ATIVA`;

export default function ImportarAlunos() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleImport = async () => {
    const rows = parseImportText(text);
    if (rows.length === 0) {
      alert('Cole a planilha com cabeçalho (SENHA\tCURSO\tTURMA\t...) e pelo menos uma linha de dados. Use TAB entre colunas.');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await runImport(rows);
      setResult(res);
    } catch (err) {
      setResult({
        created: { courses: 0, disciplinas: 0, turmas: 0, students: 0 },
        updated: { students: 0 },
        errors: [(err as Error).message]
      });
    } finally {
      setLoading(false);
    }
  };

  const rows = parseImportText(text).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Importar Alunos</h1>
        <p className="text-gray-600 text-sm mt-1">
          Cole abaixo os dados no formato planilha (TAB entre colunas). Cabeçalho: <strong>SENHA (CPF)</strong>, <strong>CURSO</strong>, <strong>TURMA</strong>, <strong>TURNO</strong>, <strong>ANO</strong>, <strong>INICIO</strong>, <strong>TERMINO</strong>, <strong>DISCIPLINAS</strong>, <strong>MAX ALUNOS</strong>, <strong>STATUS</strong>. O que não existir no banco será criado (curso, disciplinas, turma, aluno).
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Dados da planilha (copie e cole)</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXEMPLO}
          rows={14}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 font-mono text-sm"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-sm text-gray-500">
            {rows > 0 ? `${rows} linha(s) de dados detectada(s)` : 'Nenhuma linha de dados'}
          </span>
          <button
            type="button"
            onClick={handleImport}
            disabled={loading || rows === 0}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Importando...' : 'Importar'}
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800">Resultado da importação</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-green-700">{result.created.courses}</div>
              <div className="text-sm text-green-600">Cursos criados</div>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-blue-700">{result.created.disciplinas}</div>
              <div className="text-sm text-blue-600">Disciplinas criadas</div>
            </div>
            <div className="bg-amber-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-amber-700">{result.created.turmas}</div>
              <div className="text-sm text-amber-600">Turmas criadas</div>
            </div>
            <div className="bg-emerald-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-emerald-700">{result.created.students}</div>
              <div className="text-sm text-emerald-600">Alunos criados</div>
            </div>
          </div>
          {result.updated.students > 0 && (
            <div className="bg-gray-50 rounded-lg p-3">
              <span className="font-medium text-gray-700">{result.updated.students}</span>
              <span className="text-gray-600"> aluno(s) já existiam e foram atualizados (curso/turma).</span>
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="border border-red-200 bg-red-50 rounded-lg p-4">
              <div className="font-medium text-red-800 mb-2">Erros ({result.errors.length})</div>
              <ul className="list-disc list-inside text-sm text-red-700 space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
