// =============================================
// CONFIG: DECLARAÇÃO DE MATRÍCULA - PÓS
// Instituições certificadoras + textos editáveis
// =============================================

import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, PlusIcon, TrashIcon, CheckIcon, AcademicCapIcon } from '@heroicons/react/24/outline';
import {
  getSchoolSettings,
  saveDeclaracaoMatriculaPosSettings,
  DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE,
} from '../services/documentService';
import type { CertifyingInstitution, DeclaracaoMatriculaPosTemplateConfig, SchoolSettings } from '../types';
import { logGestaoAuditoria } from '../../../lib/storage';

const PLACEHOLDERS = [
  { key: 'NOME_ALUNO', desc: 'Nome do aluno' },
  { key: 'CPF_ALUNO', desc: 'CPF' },
  { key: 'CODIGO_MATRICULA_ALUNO', desc: 'Código da matrícula' },
  { key: 'CURSO_MATRICULADO', desc: 'Nome do curso' },
  { key: 'TURMANOME', desc: 'Turma' },
  { key: 'DATA_INICIO_ALUNO_TURMA', desc: 'Data de início' },
  { key: 'CARGA_HORARIA', desc: 'Carga horária total' },
  { key: 'DURACAO_PREVISTA', desc: 'Duração prevista' },
  { key: 'INSTITUICAO_NOME', desc: 'Nome da instituição certificadora (selecionada)' },
  { key: 'INSTITUICAO_CNPJ', desc: 'CNPJ da instituição' },
  { key: 'INSTITUICAO_PORTARIA_MEC', desc: 'Portaria MEC da instituição' },
  { key: 'POLO_TEXTO', desc: 'Texto do polo (ex.: polo Vila Azevedo – SP, denominado)' },
  { key: 'POLO_NOME', desc: 'Nome do polo (use {{RAZAO_SOCIAL_POLO}} para a escola)' },
  { key: 'RAZAO_SOCIAL_POLO', desc: 'Razão social da escola (polo)' },
];

function newInstitutionId() {
  return `cert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function DeclaracaoMatriculaPosConfigPage() {
  const [schoolId, setSchoolId] = useState('');
  const [institutions, setInstitutions] = useState<CertifyingInstitution[]>([]);
  const [template, setTemplate] = useState<DeclaracaoMatriculaPosTemplateConfig>({
    ...DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const logoInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const school = await getSchoolSettings();
    if (school) {
      setSchoolId(school.id);
      setInstitutions(
        Array.isArray(school.certifying_institutions) ? school.certifying_institutions : []
      );
      if (school.declaracao_matricula_pos_template) {
        setTemplate({
          ...DEFAULT_DECLARACAO_MATRICULA_POS_TEMPLATE,
          ...school.declaracao_matricula_pos_template,
        });
      }
    }
    setLoading(false);
  }

  function addInstitution() {
    setInstitutions([
      ...institutions,
      {
        id: newInstitutionId(),
        name: '',
        legal_name: '',
        cnpj: '',
        mec_portaria: '',
        logo_url: '',
      },
    ]);
  }

  function updateInstitution(id: string, patch: Partial<CertifyingInstitution>) {
    setInstitutions(institutions.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function removeInstitution(id: string) {
    setInstitutions(institutions.filter((i) => i.id !== id));
  }

  function handleInstitutionLogo(id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      updateInstitution(id, { logo_url: ev.target?.result as string });
    };
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!schoolId) {
      alert('Salve primeiro as configurações gerais da escola.');
      return;
    }
    const valid = institutions.filter((i) => i.name.trim() && i.cnpj.trim());
    if (valid.length === 0) {
      alert('Cadastre ao menos uma instituição com nome e CNPJ.');
      return;
    }
    setSaving(true);
    const ok = await saveDeclaracaoMatriculaPosSettings(schoolId, {
      certifying_institutions: valid,
      declaracao_matricula_pos_template: template,
    });
    setSaving(false);
    if (ok) {
      logGestaoAuditoria('Edição', 'Documentos — Declaração Pós', 'Atualizou instituições e modelo');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      alert('Erro ao salvar. Execute o SQL supabase-declaracao-matricula-pos.sql no Supabase se ainda não rodou.');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Link
            to="/gestao/documentos/config-escola"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            Configurações da Escola
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2 mb-2">
          <AcademicCapIcon className="w-8 h-8 text-indigo-600" />
          Declaração de Matrícula - Pós
        </h1>
        <p className="text-gray-600 mb-8">
          Cadastre as instituições que emitem a certificação e edite os textos do documento. Use os
          placeholders entre chaves duplas nos textos.
        </p>

        {/* Instituições */}
        <section className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Instituições certificadoras</h2>
            <button
              type="button"
              onClick={addInstitution}
              className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
            >
              <PlusIcon className="w-4 h-4" />
              Adicionar
            </button>
          </div>

          {institutions.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhuma instituição cadastrada.</p>
          ) : (
            <div className="space-y-6">
              {institutions.map((inst) => (
                <div key={inst.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex flex-wrap gap-4 mb-3">
                    <div className="w-28 h-20 border border-dashed rounded flex items-center justify-center bg-gray-50 overflow-hidden">
                      {inst.logo_url ? (
                        <img src={inst.logo_url} alt="" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-xs text-gray-400">Logo</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-[200px] space-y-2">
                      <input
                        type="text"
                        placeholder="Nome (ex.: FACULDADE VAN GOGH)"
                        value={inst.name}
                        onChange={(e) => updateInstitution(inst.id, { name: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Razão social (opcional)"
                        value={inst.legal_name || ''}
                        onChange={(e) => updateInstitution(inst.id, { legal_name: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        placeholder="CNPJ"
                        value={inst.cnpj}
                        onChange={(e) => updateInstitution(inst.id, { cnpj: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                      <textarea
                        rows={2}
                        placeholder="Portaria / credenciamento MEC"
                        value={inst.mec_portaria}
                        onChange={(e) => updateInstitution(inst.id, { mec_portaria: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeInstitution(inst.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg h-fit"
                      title="Remover"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                  <input
                    ref={(el) => {
                      logoInputRefs.current[inst.id] = el;
                    }}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleInstitutionLogo(inst.id, e)}
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRefs.current[inst.id]?.click()}
                    className="text-sm text-indigo-600 hover:underline"
                  >
                    Enviar logo da instituição
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Modelo editável */}
        <section className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Textos do documento</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
              <input
                type="text"
                value={template.document_title}
                onChange={(e) => setTemplate({ ...template, document_title: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Parágrafo principal</label>
              <textarea
                rows={5}
                value={template.body}
                onChange={(e) => setTemplate({ ...template, body: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Linha carga horária</label>
              <input
                type="text"
                value={template.line_workload}
                onChange={(e) => setTemplate({ ...template, line_workload: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Linha início do curso</label>
              <input
                type="text"
                value={template.line_start}
                onChange={(e) => setTemplate({ ...template, line_start: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Linha duração prevista</label>
              <input
                type="text"
                value={template.line_duration}
                onChange={(e) => setTemplate({ ...template, line_duration: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Texto do polo</label>
                <input
                  type="text"
                  value={template.polo_text}
                  onChange={(e) => setTemplate({ ...template, polo_text: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do polo</label>
                <input
                  type="text"
                  value={template.polo_name}
                  onChange={(e) => setTemplate({ ...template, polo_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Encerramento</label>
              <input
                type="text"
                value={template.closing}
                onChange={(e) => setTemplate({ ...template, closing: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cargo na assinatura</label>
              <input
                type="text"
                value={template.director_title}
                onChange={(e) => setTemplate({ ...template, director_title: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-2">Placeholders disponíveis</p>
            <ul className="text-xs text-gray-600 grid grid-cols-1 sm:grid-cols-2 gap-1">
              {PLACEHOLDERS.map((p) => (
                <li key={p.key}>
                  <code className="text-indigo-700">{`{{${p.key}}}`}</code> — {p.desc}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
            ) : saved ? (
              <CheckIcon className="w-5 h-5" />
            ) : null}
            {saved ? 'Salvo!' : 'Salvar configurações'}
          </button>
          <Link to="/gestao/documentos" className="text-gray-600 hover:underline text-sm">
            Ir para gerar documentos
          </Link>
        </div>
      </div>
    </div>
  );
}
