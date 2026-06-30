// =============================================
// PÁGINA: CONFIGURAR CATEGORIAS DE DOCUMENTOS
// =============================================

import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CheckIcon,
  DocumentTextIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import {
  DOCUMENT_TYPE_LABELS,
  type DocumentCategoryConfig,
  type DocumentType,
} from '../types';
import { getConfigurableDocumentTypes } from '../config/documentCategoryDefaults';
import {
  getDocumentCategoryConfigs,
  saveDocumentCategoryConfig,
  resetDocumentCategoryConfig,
} from '../services/documentCategoryService';
import {
  uploadWordTemplate,
  switchCategoryToSystemTemplate,
} from '../services/wordTemplateService';
import MergeVariablesPanel from '../components/MergeVariablesPanel';
import { logGestaoAuditoria } from '../../../lib/storage';

export default function DocumentCategoryConfigPage() {
  const [configs, setConfigs] = useState<Record<string, DocumentCategoryConfig>>({});
  const [selectedType, setSelectedType] = useState<DocumentType>(
    getConfigurableDocumentTypes()[0]
  );
  const [draft, setDraft] = useState<DocumentCategoryConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadConfigs();
  }, []);

  useEffect(() => {
    if (configs[selectedType]) {
      setDraft({ ...configs[selectedType] });
    }
  }, [selectedType, configs]);

  async function loadConfigs() {
    setLoading(true);
    try {
      const data = await getDocumentCategoryConfigs();
      setConfigs(data);
      if (data[selectedType]) setDraft({ ...data[selectedType] });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const ok = await saveDocumentCategoryConfig(draft);
      if (ok) {
        setConfigs((c) => ({ ...c, [draft.document_type]: { ...draft, customized: true } }));
        setSaved(true);
        logGestaoAuditoria(
          'Edição',
          'Categorias de Documentos',
          `Salvou template da categoria "${DOCUMENT_TYPE_LABELS[draft.document_type]}"`
        );
        setTimeout(() => setSaved(false), 2500);
      } else {
        alert('Erro ao salvar. Verifique se a coluna document_category_templates existe no Supabase.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!confirm('Restaurar textos padrão desta categoria? O modelo Word também será removido.')) return;
    const ok = await resetDocumentCategoryConfig(selectedType);
    if (ok) await loadConfigs();
  }

  async function handleWordUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadWordTemplate(selectedType, file);
      if (!result.ok) {
        alert(result.error || 'Erro ao enviar arquivo.');
        return;
      }
      await loadConfigs();
      logGestaoAuditoria(
        'Criação',
        'Categorias de Documentos',
        `Enviou modelo Word para "${DOCUMENT_TYPE_LABELS[selectedType]}"`
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleRemoveWord() {
    if (!confirm('Remover o modelo Word e voltar ao template interno?')) return;
    await switchCategoryToSystemTemplate(selectedType);
    await loadConfigs();
  }

  if (loading || !draft) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-gray-500">Carregando categorias...</div>
      </div>
    );
  }

  const types = getConfigurableDocumentTypes();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/gestao/documentos"
              className="text-sm text-orange-600 hover:underline flex items-center gap-1 mb-2"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Voltar para Documentos
            </Link>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <DocumentTextIcon className="w-7 h-7 text-orange-500" />
              Categorias e templates de documentos
            </h1>
            <p className="text-gray-600 text-sm mt-1">
              Configure o texto padrão de cada categoria ou envie um modelo Word (.docx) com variáveis{' '}
              <code className="text-xs bg-gray-100 px-1 rounded">{'{{NOME_ALUNO}}'}</code>.
              Contrato, Declaração de Matrícula e Carteirinha possuem fluxos próprios.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-100 flex items-center gap-1"
            >
              <ArrowPathIcon className="w-4 h-4" />
              Restaurar padrão
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 text-sm flex items-center gap-2"
            >
              {saved ? <CheckIcon className="w-4 h-4" /> : null}
              {saving ? 'Salvando...' : saved ? 'Salvo!' : 'Salvar alterações'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Lista de categorias */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <h2 className="text-sm font-semibold text-gray-600 mb-3 uppercase">Categorias</h2>
              <div className="space-y-1">
                {types.map((type) => {
                  const cfg = configs[type];
                  const isWord = cfg?.template_source === 'word';
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                        selectedType === type
                          ? 'bg-orange-100 text-orange-900 font-medium'
                          : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <span className="block leading-tight">{DOCUMENT_TYPE_LABELS[type]}</span>
                      <span className="flex gap-1 mt-1">
                        <span
                          className={`text-[10px] px-1 py-0.5 rounded ${
                            isWord ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {isWord ? 'Word' : 'Interno'}
                        </span>
                        {cfg?.customized && (
                          <span className="text-[10px] px-1 py-0.5 rounded bg-amber-100 text-amber-700">
                            Editado
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                {DOCUMENT_TYPE_LABELS[selectedType]}
              </h2>

              <label className="flex items-center gap-2 mb-4">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">Categoria ativa em &quot;Adicionar documento&quot;</span>
              </label>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Título do documento</label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Texto introdutório</label>
                <textarea
                  value={draft.intro_text}
                  onChange={(e) => setDraft({ ...draft, intro_text: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 font-mono text-sm"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seções do corpo
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, body_sections: [...draft.body_sections, ''] })
                    }
                    className="ml-2 text-xs text-orange-600 hover:underline"
                  >
                    + Adicionar parágrafo
                  </button>
                </label>
                {draft.body_sections.map((section, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <textarea
                      value={section}
                      onChange={(e) => {
                        const next = [...draft.body_sections];
                        next[i] = e.target.value;
                        setDraft({ ...draft, body_sections: next });
                      }}
                      rows={2}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-900 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.body_sections.filter((_, j) => j !== i);
                        setDraft({ ...draft, body_sections: next.length ? next : [''] });
                      }}
                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Texto de encerramento</label>
                <textarea
                  value={draft.closing_text}
                  onChange={(e) => setDraft({ ...draft, closing_text: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 font-mono text-sm"
                />
              </div>
            </div>

            {/* Modelo Word */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold text-gray-800 mb-2">Modelo Word (.docx)</h3>
              <p className="text-sm text-gray-600 mb-4">
                Envie um documento Word com variáveis como {'{{NOME_ALUNO}}'}, {'{{CURSO_MATRICULADO}}'} etc.
                Ao gerar, o sistema preenche automaticamente e baixa o .docx.
              </p>
              {draft.word_template_name ? (
                <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                  <div>
                    <p className="text-sm font-medium text-blue-900">{draft.word_template_name}</p>
                    {draft.word_template_updated_at && (
                      <p className="text-xs text-blue-600">
                        Atualizado em{' '}
                        {new Date(draft.word_template_updated_at).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveWord}
                    className="text-red-600 hover:bg-red-50 p-2 rounded"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-500 mb-3">Nenhum modelo Word cadastrado — usando template interno.</p>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={handleWordUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm flex items-center gap-2"
              >
                <ArrowUpTrayIcon className="w-4 h-4" />
                {uploading ? 'Enviando...' : draft.word_template_name ? 'Substituir Word' : 'Enviar modelo Word'}
              </button>
            </div>
          </div>

          {/* Variáveis */}
          <div className="lg:col-span-4">
            <MergeVariablesPanel />
            <div className="mt-4 bg-white rounded-xl shadow p-4 text-sm text-gray-600">
              <p className="font-medium text-gray-800 mb-2">Como funciona</p>
              <ul className="list-disc pl-4 space-y-1 text-xs">
                <li>
                  <strong>Interno:</strong> cabeçalho, logo, assinaturas e carimbo são preenchidos automaticamente.
                </li>
                <li>
                  <strong>Word:</strong> apenas o conteúdo do .docx é preenchido; formate layout no Word.
                </li>
                <li>
                  Campos manuais (motivo, observações…) são definidos nos defaults de cada categoria.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
