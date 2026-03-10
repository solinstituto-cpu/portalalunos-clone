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
  CheckIcon
} from '@heroicons/react/24/outline';
import type { ContractTemplate, ContractClause } from '../types';
import {
  getContractTemplates,
  saveContractTemplate,
  removeContractTemplate,
  DEFAULT_MODALIDADES
} from '../services/documentService';

function generateId() {
  return `clause_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function ContratoModelosPage() {
  const [allTemplates, setAllTemplates] = useState<Record<string, ContractTemplate>>({});
  const [modalidades, setModalidades] = useState<string[]>(DEFAULT_MODALIDADES);
  const [selectedModalidade, setSelectedModalidade] = useState<string>(DEFAULT_MODALIDADES[0]);
  const [template, setTemplate] = useState<ContractTemplate | null>(null);
  const [editingClauseId, setEditingClauseId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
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
    setEditingClauseId(null);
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
    setEditingClauseId(newClause.id);
  };

  const handleRemoveClause = (id: string) => {
    if (!template) return;
    if (!confirm('Remover esta cláusula?')) return;
    setTemplate({
      ...template,
      clauses: template.clauses.filter(c => c.id !== id)
    });
    if (editingClauseId === id) setEditingClauseId(null);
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
    setModalidades(prev => prev.filter(x => x !== m));
    if (selectedModalidade === m) {
      const rest = modalidades.filter(x => x !== m);
      setSelectedModalidade(rest[0]);
    }
  };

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
          {/* Tabs de modalidade */}
          <div className="border-b border-gray-200 bg-gray-50 px-4 flex flex-wrap gap-2 items-center">
            <span className="text-sm font-medium text-gray-500 py-3 mr-2">Modalidade:</span>
            {modalidades.map(m => (
              <div key={m} className="flex items-center gap-0.5">
                <button
                  onClick={() => setSelectedModalidade(m)}
                  className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
                    selectedModalidade === m
                      ? 'bg-white border border-b-0 border-gray-200 text-green-700 -mb-px'
                      : 'text-gray-600 hover:bg-gray-100'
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
            <button
              onClick={addNewModalidade}
              className="px-3 py-2 text-green-600 hover:bg-green-50 rounded-lg text-sm flex items-center gap-1"
            >
              <PlusIcon className="w-4 h-4" /> Nova modalidade
            </button>
          </div>

          <div className="p-6">
            <p className="text-sm text-gray-500 mb-4">
              Cláusulas do contrato para <strong>{selectedModalidade}</strong>. Use placeholders nos textos: {'{{NOME_ALUNO}}'}, {'{{VALOR_COM_DESCONTO}}'}, {'{{DATA_VENCIMENTO}}'}, {'{{VENDIDO_POR}}'}, {'{{CURSO_MATRICULADO}}'}, {'{{MODALIDADE}}'}, etc.
            </p>

            <div className="space-y-4">
              {template?.clauses.map((clause) => (
                <div
                  key={clause.id}
                  className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <input
                      type="text"
                      value={clause.title}
                      onChange={(e) => handleUpdateClause(clause.id, 'title', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg font-medium bg-white text-gray-900"
                      placeholder="Título da cláusula"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveClause(clause.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      title="Remover cláusula"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                  <textarea
                    value={clause.body}
                    onChange={(e) => handleUpdateClause(clause.id, 'body', e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900"
                    placeholder="Texto da cláusula (use {{PLACEHOLDER}} para dados do aluno/curso)"
                  />
                </div>
              ))}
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
