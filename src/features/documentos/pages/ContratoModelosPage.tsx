// =============================================
// PÁGINA: EDITAR MODELOS DE CONTRATO (cláusulas por modalidade)
// =============================================

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  DocumentDuplicateIcon,
  PlusIcon,
  TrashIcon,
  ArrowLeftIcon,
  CheckIcon,
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from '@heroicons/react/24/outline';
import type { ContractTemplate, ContractClause } from '../types';
import {
  getContractTemplates,
  saveContractTemplate,
  removeContractTemplate,
  DEFAULT_MODALIDADES
} from '../services/documentService';
import { logGestaoAuditoria } from '../../../lib/storage';

const CONTRACT_PLACEHOLDERS: Array<{ key: string; description: string }> = [
  { key: 'NOME_ALUNO', description: 'Nome completo do aluno' },
  { key: 'EMAIL_ALUNO', description: 'E-mail do aluno' },
  { key: 'TELEFONE_CELULAR_ALUNO', description: 'Telefone celular do aluno' },
  { key: 'ENDERECO_ALUNO', description: 'Endereço do aluno' },
  { key: 'ENDERECO_ALUNO_CEP', description: 'CEP do aluno' },
  { key: 'DATA_NASCIMENTO_ALUNO', description: 'Data de nascimento do aluno' },
  { key: 'CPF_ALUNO', description: 'CPF do aluno' },
  { key: 'RG_ALUNO', description: 'RG do aluno' },
  { key: 'CODIGO_MATRICULA_ALUNO', description: 'Código da matrícula do aluno' },
  { key: 'DATA_INICIO_ALUNO_TURMA', description: 'Data prevista de início do aluno na turma' },
  { key: 'CURSO_MATRICULADO', description: 'Nome do curso da matrícula' },
  { key: 'NUMERO_SEMESTRE', description: 'Número de semestres/períodos do curso' },
  { key: 'NUMERO_SEMESTRES', description: 'Número de semestres/períodos do curso' },
  { key: 'QUANTIDADE_AULAS', description: 'Quantidade total de aulas do curso' },
  { key: 'DURACAO_CURSO', description: 'Duração do curso em meses (texto)' },
  { key: 'MODALIDADE', description: 'Modalidade da matrícula' },
  { key: 'VALOR_PARCELA_SEM_DESCONTO', description: 'Valor da parcela sem desconto' },
  { key: 'VALOR_PARCELA_COM_DESCONTO', description: 'Valor da parcela com desconto' },
  { key: 'VALOR_MATRICULA', description: 'Valor da matrícula' },
  { key: 'VALOR_PARCELA', description: 'Valor da parcela (com desconto)' },
  { key: 'NUM_PARCELAS', description: 'Quantidade de parcelas' },
  { key: 'DATA_VENCIMENTO', description: 'Data de vencimento da 1a parcela' },
  { key: 'DIA_VENCIMENTO', description: 'Somente o dia do vencimento (DD)' },
  { key: 'DIA_VENCIMENTO_PARCELA', description: 'Somente o dia do vencimento (DD)' },
  { key: 'VALOR_COM_DESCONTO', description: 'Valor com desconto' },
  { key: 'VALOR_SEM_DESCONTO', description: 'Valor sem desconto' },
  { key: 'CARGA_HORARIA', description: 'Carga horária do curso' },
  { key: 'VALOR_TOTAL_CURSO', description: 'Valor total do curso (com desconto)' },
  { key: 'VALOR_TOTAL_CURSO_COM_DESCONTO', description: 'Valor total do curso (com desconto)' },
  { key: 'VALOR_TOTAL_CURSO_SEM_DESCONTO', description: 'Valor total do curso (sem desconto)' },
  { key: 'DISCIPLINAS', description: 'Lista de disciplinas da matrícula' },
  { key: 'VENDIDO_POR', description: 'Nome do vendedor/responsável comercial' },
  { key: 'RAZAO_SOCIAL', description: 'Razão social da escola' },
  { key: 'TELEFONE_ESCOLA', description: 'Telefone da escola' },
  { key: 'CNPJ_ESCOLA', description: 'CNPJ da escola' },
  { key: 'ENDERECO_ESCOLA', description: 'Endereço da escola' },
  { key: 'DATA_CONTRATO', description: 'Data do contrato' }
];

function generateId() {
  return `clause_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function ContratoModelosPage() {
  const [allTemplates, setAllTemplates] = useState<Record<string, ContractTemplate>>({});
  const [modalidades, setModalidades] = useState<string[]>(DEFAULT_MODALIDADES);
  const [modalidadeSearch, setModalidadeSearch] = useState('');
  const [selectedModalidade, setSelectedModalidade] = useState<string>(DEFAULT_MODALIDADES[0]);
  const [template, setTemplate] = useState<ContractTemplate | null>(null);
  const [selectedClauseId, setSelectedClauseId] = useState<string | null>(null);
  const [clauseSearch, setClauseSearch] = useState('');
  const [saved, setSaved] = useState(false);
  const [copiedPlaceholder, setCopiedPlaceholder] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const all = await getContractTemplates();
        if (cancelled) return;
        setAllTemplates(all);
        const keys = Object.keys(all);
        const combined = [...new Set([...DEFAULT_MODALIDADES, ...keys])];
        setModalidades(combined);
        if (!combined.includes(selectedModalidade)) setSelectedModalidade(combined[0]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const t = allTemplates[selectedModalidade];
    if (t?.clauses?.length) {
      setTemplate(t);
    } else {
      setTemplate({ modality: selectedModalidade, clauses: [] });
    }
    const firstClauseId = (t?.clauses?.[0]?.id ?? null);
    setSelectedClauseId(firstClauseId);
    setClauseSearch('');
  }, [selectedModalidade, allTemplates]);

  const handleAddClause = () => {
    const newClause: ContractClause = {
      id: generateId(),
      title: 'Nova cláusula',
      body: 'Texto da cláusula. Use placeholders como {{NOME_ALUNO}}, {{VALOR_COM_DESCONTO}}, {{DATA_VENCIMENTO}}, {{VENDIDO_POR}}, {{CURSO_MATRICULADO}}, {{MODALIDADE}}, etc.'
    };
    setTemplate(prev => prev
      ? { ...prev, clauses: [...prev.clauses, newClause] }
      : { modality: selectedModalidade, clauses: [newClause] }
    );
    setSelectedClauseId(newClause.id);
  };

  const handleRemoveClause = (id: string) => {
    if (!template) return;
    if (!confirm('Remover esta cláusula?')) return;
    setTemplate({
      ...template,
      clauses: template.clauses.filter(c => c.id !== id)
    });
    if (selectedClauseId === id) {
      const next = template.clauses.find((c) => c.id !== id);
      setSelectedClauseId(next?.id ?? null);
    }
  };

  const handleUpdateClause = (id: string, field: 'title' | 'body', value: string) => {
    if (!template) return;
    setTemplate({
      ...template,
      clauses: template.clauses.map(c =>
        c.id === id ? { ...c, [field]: value } : c
      )
    });
  };

  const handleSave = async () => {
    if (!template) return;
    await saveContractTemplate(selectedModalidade, template);
    const all = await getContractTemplates();
    setAllTemplates(all);
    logGestaoAuditoria(
      'Edição',
      'Documentos — modelos de contrato',
      `Salvou modelo da modalidade "${selectedModalidade}" (${template.clauses?.length ?? 0} cláusula(s))`
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const addNewModalidade = () => {
    const name = window.prompt('Nome da nova modalidade (ex.: Especialização):');
    if (!name?.trim()) return;
    if (modalidades.includes(name.trim())) {
      setSelectedModalidade(name.trim());
      return;
    }
    setModalidades(prev => [...prev, name.trim()]);
    setSelectedModalidade(name.trim());
    setTemplate({ modality: name.trim(), clauses: [] });
  };

  const handleRemoveModalidade = async (m: string) => {
    if (modalidades.length <= 1) {
      alert('É necessário manter pelo menos uma modalidade.');
      return;
    }
    if (!confirm(`Excluir a modalidade "${m}"? O modelo de contrato desta modalidade será removido.`)) return;
    await removeContractTemplate(m);
    const all = await getContractTemplates();
    setAllTemplates(all);
    logGestaoAuditoria('Exclusão', 'Documentos — modelos de contrato', `Removeu modalidade/modelo "${m}"`);
    setModalidades(prev => prev.filter(x => x !== m));
    if (selectedModalidade === m) {
      const rest = modalidades.filter(x => x !== m);
      setSelectedModalidade(rest[0]);
    }
  };

  const handleCopyPlaceholder = async (key: string) => {
    const value = `{{${key}}}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPlaceholder(key);
      setTimeout(() => setCopiedPlaceholder(null), 1500);
    } catch {
      alert(`Não foi possível copiar automaticamente. Copie manualmente: ${value}`);
    }
  };

  const handleMoveClause = (id: string, direction: 'up' | 'down') => {
    setTemplate((prev) => {
      if (!prev) return prev;
      const currentIndex = prev.clauses.findIndex((c) => c.id === id);
      if (currentIndex === -1) return prev;
      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= prev.clauses.length) return prev;
      const nextClauses = [...prev.clauses];
      const [item] = nextClauses.splice(currentIndex, 1);
      nextClauses.splice(targetIndex, 0, item);
      return { ...prev, clauses: nextClauses };
    });
  };

  const filteredModalidades = modalidades.filter((m) =>
    m.toLowerCase().includes(modalidadeSearch.trim().toLowerCase())
  );
  const clauses = template?.clauses ?? [];
  const filteredClauses = clauses.filter((c) =>
    `${c.title} ${c.body}`.toLowerCase().includes(clauseSearch.trim().toLowerCase())
  );
  const selectedClause = clauses.find((c) => c.id === selectedClauseId) ?? null;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {loading && (
          <p className="text-gray-500 text-sm mb-4">Carregando modelos...</p>
        )}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/gestao/documentos"
              className="p-2 rounded-lg hover:bg-gray-200 text-gray-600"
            >
              <ArrowLeftIcon className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <DocumentDuplicateIcon className="w-7 h-7 text-green-600" />
                Modelos de Contrato
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                Edite as cláusulas por modalidade. As cláusulas mudam de modalidade para modalidade.
              </p>
            </div>
          </div>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-50"
          >
            {saved ? <CheckIcon className="w-5 h-5" /> : null}
            {saved ? 'Salvo!' : 'Salvar alterações'}
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Lista de modalidades */}
          <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-sm font-medium text-gray-600">Modalidades</span>
              <button
                onClick={addNewModalidade}
                className="px-3 py-2 text-green-600 hover:bg-green-50 rounded-lg text-sm flex items-center gap-1"
              >
                <PlusIcon className="w-4 h-4" /> Nova modalidade
              </button>
            </div>
            <div className="relative mb-3 max-w-sm">
              <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={modalidadeSearch}
                onChange={(e) => setModalidadeSearch(e.target.value)}
                placeholder="Buscar modalidade..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div className="max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
              {filteredModalidades.map((m) => (
                <div key={m} className="flex items-center gap-2 px-2 py-1.5">
                  <button
                    onClick={() => setSelectedModalidade(m)}
                    className={`flex-1 text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      selectedModalidade === m
                        ? 'bg-green-100 text-green-800'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {m}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleRemoveModalidade(m); }}
                    className={`p-1.5 rounded-lg transition-colors ${
                      modalidades.length <= 1
                        ? 'text-gray-300 cursor-not-allowed'
                        : 'text-gray-400 hover:bg-red-50 hover:text-red-600'
                    }`}
                    title={modalidades.length <= 1 ? 'Mantenha pelo menos uma modalidade' : 'Excluir modalidade'}
                    disabled={modalidades.length <= 1}
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {filteredModalidades.length === 0 && (
                <span className="block text-sm text-gray-400 py-3 px-3">Nenhuma modalidade encontrada.</span>
              )}
            </div>
          </div>

          <div className="p-6">
            <p className="text-sm text-gray-500 mb-4">
              Cláusulas do contrato para <strong>{selectedModalidade}</strong>. Use placeholders nos textos: {'{{NOME_ALUNO}}'}, {'{{VALOR_COM_DESCONTO}}'}, {'{{DATA_VENCIMENTO}}'}, {'{{VENDIDO_POR}}'}, {'{{CURSO_MATRICULADO}}'}, {'{{MODALIDADE}}'}, etc.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1 border border-gray-200 rounded-lg bg-gray-50 p-3">
                <div className="relative mb-3">
                  <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={clauseSearch}
                    onChange={(e) => setClauseSearch(e.target.value)}
                    placeholder="Buscar cláusula..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                  />
                </div>
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredClauses.map((clause, index) => {
                    const realIndex = clauses.findIndex((c) => c.id === clause.id);
                    const canMoveUp = realIndex > 0;
                    const canMoveDown = realIndex >= 0 && realIndex < clauses.length - 1;
                    return (
                      <div key={clause.id} className="flex items-stretch gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedClauseId(clause.id)}
                          className={`flex-1 text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                            selectedClauseId === clause.id
                              ? 'bg-green-100 border-green-300 text-green-800'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          <p className="font-semibold truncate">
                            {clause.title?.trim() || `Cláusula ${index + 1}`}
                          </p>
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {clause.body?.trim() || 'Sem conteúdo'}
                          </p>
                        </button>
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveClause(clause.id, 'up')}
                            disabled={!canMoveUp}
                            className="p-1.5 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Mover para cima"
                          >
                            <ArrowUpIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveClause(clause.id, 'down')}
                            disabled={!canMoveDown}
                            className="p-1.5 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Mover para baixo"
                          >
                            <ArrowDownIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {filteredClauses.length === 0 && (
                    <p className="text-xs text-gray-400 px-1">Nenhuma cláusula encontrada.</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2">
                {selectedClause ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-xs text-gray-500">
                        Ordem da cláusula: {Math.max(clauses.findIndex((c) => c.id === selectedClause.id) + 1, 1)} de {clauses.length}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleMoveClause(selectedClause.id, 'up')}
                          disabled={clauses.findIndex((c) => c.id === selectedClause.id) <= 0}
                          className="inline-flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ArrowUpIcon className="w-3.5 h-3.5" />
                          Subir
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveClause(selectedClause.id, 'down')}
                          disabled={clauses.findIndex((c) => c.id === selectedClause.id) >= clauses.length - 1}
                          className="inline-flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ArrowDownIcon className="w-3.5 h-3.5" />
                          Descer
                        </button>
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <input
                        type="text"
                        value={selectedClause.title}
                        onChange={(e) => handleUpdateClause(selectedClause.id, 'title', e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg font-medium bg-white text-gray-900"
                        placeholder="Título da cláusula"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveClause(selectedClause.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Remover cláusula"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                    <textarea
                      value={selectedClause.body}
                      onChange={(e) => handleUpdateClause(selectedClause.id, 'body', e.target.value)}
                      rows={12}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
                      placeholder="Texto da cláusula (use {{PLACEHOLDER}} para dados do aluno/curso)"
                    />
                  </div>
                ) : (
                  <div className="border border-dashed border-gray-300 rounded-lg p-6 text-sm text-gray-500 bg-gray-50">
                    Selecione uma cláusula na lista para editar.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-green-200 bg-green-50/40 p-4">
              <p className="text-sm font-semibold text-green-800 mb-2">
                Variáveis disponíveis para usar no contrato
              </p>
              <p className="text-xs text-gray-600 mb-3">
                Copie e cole no texto exatamente no formato com chaves, por exemplo: {'{{NOME_ALUNO}}'}.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {CONTRACT_PLACEHOLDERS.map((item) => (
                  <div key={item.key} className="flex items-start gap-2 rounded border border-green-100 bg-white px-2 py-1.5">
                    <code className="text-xs text-green-800 bg-green-100 rounded px-1.5 py-0.5 whitespace-nowrap">
                      {`{{${item.key}}}`}
                    </code>
                    <span className="text-xs text-gray-600 leading-5 flex-1">{item.description}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyPlaceholder(item.key)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs border transition-colors ${
                        copiedPlaceholder === item.key
                          ? 'bg-green-100 text-green-700 border-green-300'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                      title={`Copiar {{${item.key}}}`}
                    >
                      {copiedPlaceholder === item.key ? (
                        <>
                          <CheckIcon className="w-3.5 h-3.5" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <ClipboardDocumentIcon className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddClause}
              className="mt-4 px-4 py-2 border-2 border-dashed border-green-500 text-green-700 rounded-lg hover:bg-green-50 flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              Adicionar cláusula
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
