// =============================================
// MODAL: ADICIONAR DOCUMENTO MANUALMENTE
// =============================================

import { useState, useEffect, useRef } from 'react';
import {
  XMarkIcon,
  DocumentPlusIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
} from '@heroicons/react/24/outline';
import html2pdf from 'html2pdf.js';
import { supabase } from '../../../lib/supabase';
import {
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
  type DocumentCategoryConfig,
  type GenericCategoryDocumentData,
} from '../types';
import { DOCUMENT_CATEGORY_SCOPES } from '../config/documentCategoryDefaults';
import { getDocumentCategoryConfigs } from '../services/documentCategoryService';
import {
  buildGenericCategoryDocumentData,
  buildMergeVariablesForWord,
} from '../services/documentMergeService';
import { fillWordTemplate, downloadBlob } from '../services/wordTemplateService';
import type { DocumentContext, StudentForDocument, EnrollmentOption } from '../services/documentService';
import { GenericCategoryDocumentTemplate } from '../templates';
import { saveGeneratedDocument } from '../services/documentService';
import { getCurrentUser } from '../../../lib/storage';

type Step = 'category' | 'context' | 'fields' | 'preview';

interface Props {
  open: boolean;
  onClose: () => void;
  students: StudentForDocument[];
  preselectedStudent?: StudentForDocument | null;
  preselectedEnrollment?: EnrollmentOption | null;
}

interface TurmaOption {
  id: string;
  name: string;
  course_id?: string;
  course_name?: string;
}

interface CourseOption {
  id: string;
  name: string;
}

export default function AdicionarDocumentoModal({
  open,
  onClose,
  students,
  preselectedStudent,
  preselectedEnrollment,
}: Props) {
  const [step, setStep] = useState<Step>('category');
  const [categories, setCategories] = useState<Record<string, DocumentCategoryConfig>>({});
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<DocumentType | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentForDocument | null>(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState<EnrollmentOption | null>(null);
  const [selectedTurmaId, setSelectedTurmaId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [turmas, setTurmas] = useState<TurmaOption[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [manualValues, setManualValues] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<GenericCategoryDocumentData | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setStep('category');
    setSelectedType(null);
    setSelectedStudent(preselectedStudent ?? null);
    setSelectedEnrollment(preselectedEnrollment ?? null);
    setManualValues({});
    setPreviewData(null);
    loadCategories();
    loadScopeOptions();
  }, [open, preselectedStudent, preselectedEnrollment]);

  async function loadCategories() {
    setLoading(true);
    try {
      const configs = await getDocumentCategoryConfigs();
      const enabled = Object.fromEntries(
        Object.entries(configs).filter(([, c]) => c.enabled)
      );
      setCategories(enabled);
    } finally {
      setLoading(false);
    }
  }

  async function loadScopeOptions() {
    const [{ data: turmasData }, { data: coursesData }] = await Promise.all([
      supabase.from('turmas').select('id, name, course_id'),
      supabase.from('courses').select('id, name'),
    ]);
    const courseMap = new Map(
      ((coursesData || []) as Array<{ id: string; name: string }>).map((c) => [c.id, c.name])
    );
    setTurmas(
      ((turmasData || []) as Array<{ id: string; name: string; course_id?: string }>).map((t) => ({
        id: t.id,
        name: t.name,
        course_id: t.course_id,
        course_name: t.course_id ? courseMap.get(t.course_id) : undefined,
      }))
    );
    setCourses((coursesData as CourseOption[]) || []);
  }

  if (!open) return null;

  const selectedCategory = selectedType ? categories[selectedType] : null;
  const scope = selectedType ? DOCUMENT_CATEGORY_SCOPES[selectedType] : 'student';

  const studentCategories = Object.values(categories).filter((c) => c.scope === 'student');
  const turmaCategories = Object.values(categories).filter((c) => c.scope === 'turma');
  const courseCategories = Object.values(categories).filter((c) => c.scope === 'course');

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.matricula || '').toLowerCase().includes(q)
    );
  });

  function getDocContext(): DocumentContext | undefined {
    if (selectedEnrollment) {
      return { course_id: selectedEnrollment.course_id, turma_id: selectedEnrollment.turma_id };
    }
    if (selectedStudent?.course_id || selectedStudent?.turma_id) {
      return { course_id: selectedStudent.course_id, turma_id: selectedStudent.turma_id };
    }
    return undefined;
  }

  function validateManualFields(): boolean {
    if (!selectedCategory) return false;
    for (const field of selectedCategory.manual_fields) {
      if (field.required && !manualValues[field.key]?.trim()) {
        alert(`Preencha o campo obrigatório: ${field.label}`);
        return false;
      }
    }
    return true;
  }

  async function handleGeneratePreview() {
    if (!selectedCategory || !selectedType) return;
    if (!validateManualFields()) return;

    if (scope === 'student' && !selectedStudent) {
      alert('Selecione um aluno.');
      return;
    }
    if (scope === 'turma' && !selectedTurmaId) {
      alert('Selecione uma turma.');
      return;
    }
    if (scope === 'course' && !selectedCourseId) {
      alert('Selecione um curso.');
      return;
    }

    setGenerating(true);
    try {
      if (selectedCategory.template_source === 'word') {
        const mergeVars = await buildMergeVariablesForWord(
          selectedType,
          scope === 'student' ? selectedStudent!.id : null,
          getDocContext(),
          manualValues,
          {
            turmaId: scope === 'turma' ? selectedTurmaId : selectedEnrollment?.turma_id,
            courseId: scope === 'course' ? selectedCourseId : selectedEnrollment?.course_id,
          }
        );
        const blob = await fillWordTemplate(selectedType, mergeVars);
        if (!blob) {
          alert('Erro ao preencher o modelo Word. Verifique se há template cadastrado para esta categoria.');
          return;
        }
        const studentName = selectedStudent?.name?.replace(/\s+/g, '_') || 'documento';
        downloadBlob(blob, `${selectedType}_${studentName}.docx`);
        onClose();
        return;
      }

      const data = await buildGenericCategoryDocumentData(
        selectedCategory,
        scope === 'student' ? selectedStudent!.id : null,
        getDocContext(),
        manualValues,
        {
          turmaId: scope === 'turma' ? selectedTurmaId : selectedEnrollment?.turma_id,
          courseId: scope === 'course' ? selectedCourseId : selectedEnrollment?.course_id,
        }
      );
      if (!data) {
        alert('Erro ao montar dados do documento.');
        return;
      }
      setPreviewData(data);
      setStep('preview');
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar documento.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownloadPdf() {
    if (!previewRef.current || !previewData || !selectedType) return;
    setGenerating(true);
    try {
      const studentName = previewData.student_name?.replace(/\s+/g, '_') || 'documento';
      await html2pdf()
        .set({
          margin: 0,
          filename: `${selectedType}_${studentName}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(previewRef.current)
        .save();

      const user = getCurrentUser();
      if (selectedStudent) {
        await saveGeneratedDocument({
          student_id: selectedStudent.id,
          template_type: selectedType,
          document_data: { source: 'manual_category', template_source: 'system', ...manualValues },
          generated_by: user?.id || '',
        });
      }
    } finally {
      setGenerating(false);
    }
  }

  function renderCategoryCard(cat: DocumentCategoryConfig) {
    const isWord = cat.template_source === 'word';
    return (
      <button
        key={cat.document_type}
        type="button"
        onClick={() => {
          setSelectedType(cat.document_type);
          setManualValues({});
          setStep('context');
        }}
        className="text-left p-4 rounded-xl border-2 border-slate-200 hover:border-orange-400 hover:bg-orange-50 transition-all"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-gray-800 text-sm leading-snug">
            {DOCUMENT_TYPE_LABELS[cat.document_type]}
          </p>
          <ChevronRightIcon className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
        </div>
        <div className="flex gap-1.5 mt-2 flex-wrap">
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
              isWord ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {isWord ? 'Word' : 'Interno'}
          </span>
          {cat.scope !== 'student' && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">
              {cat.scope === 'turma' ? 'Por turma' : 'Por curso'}
            </span>
          )}
        </div>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
          <div className="flex items-center gap-3">
            <DocumentPlusIcon className="w-7 h-7 text-orange-600" />
            <div>
              <h2 className="text-lg font-bold text-gray-800">Adicionar documento</h2>
              <p className="text-xs text-gray-500">
                {step === 'category' && 'Escolha a categoria do documento'}
                {step === 'context' && 'Selecione aluno, turma ou curso'}
                {step === 'fields' && 'Preencha as informações do documento'}
                {step === 'preview' && 'Pré-visualização'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Carregando categorias...</div>
          ) : step === 'category' ? (
            <div className="space-y-6">
              {studentCategories.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
                    Documentos por aluno
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {studentCategories.map(renderCategoryCard)}
                  </div>
                </div>
              )}
              {turmaCategories.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
                    Documentos por turma
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {turmaCategories.map(renderCategoryCard)}
                  </div>
                </div>
              )}
              {courseCategories.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wide">
                    Documentos por curso
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {courseCategories.map(renderCategoryCard)}
                  </div>
                </div>
              )}
            </div>
          ) : step === 'context' ? (
            <div className="space-y-4">
              {selectedCategory && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
                  <strong>{DOCUMENT_TYPE_LABELS[selectedCategory.document_type]}</strong>
                  <span className="ml-2 text-xs text-gray-600">
                    Modelo: {selectedCategory.template_source === 'word' ? 'Word (.docx)' : 'Interno do sistema'}
                  </span>
                </div>
              )}

              {scope === 'student' && (
                <>
                  <input
                    type="text"
                    placeholder="Buscar aluno..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                  />
                  <div className="max-h-48 overflow-y-auto space-y-1 border border-gray-200 rounded-lg">
                    {filteredStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedStudent(s);
                          const en =
                            s.enrollments?.length === 1
                              ? s.enrollments[0]
                              : s.enrollments?.find(
                                  (e) =>
                                    e.course_id === s.course_id && e.turma_id === s.turma_id
                                ) ?? null;
                          setSelectedEnrollment(en);
                        }}
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-orange-50 ${
                          selectedStudent?.id === s.id ? 'bg-orange-100 font-medium' : ''
                        }`}
                      >
                        {s.name}
                        {s.matricula && (
                          <span className="text-gray-500 ml-2 text-xs">Mat: {s.matricula}</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {selectedStudent?.enrollments && selectedStudent.enrollments.length > 1 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Curso/Turma
                      </label>
                      <select
                        value={
                          selectedEnrollment
                            ? `${selectedEnrollment.course_id}|${selectedEnrollment.turma_id}`
                            : ''
                        }
                        onChange={(e) => {
                          const [course_id, turma_id] = e.target.value.split('|');
                          const opt = selectedStudent.enrollments?.find(
                            (en) => en.course_id === course_id && en.turma_id === turma_id
                          );
                          if (opt) setSelectedEnrollment(opt);
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                      >
                        {selectedStudent.enrollments.map((en) => (
                          <option
                            key={`${en.course_id}-${en.turma_id}`}
                            value={`${en.course_id}|${en.turma_id}`}
                          >
                            {en.course_name} — {en.turma_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {scope === 'turma' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
                  <select
                    value={selectedTurmaId}
                    onChange={(e) => setSelectedTurmaId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  >
                    <option value="">Selecione...</option>
                    {turmas.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.course_name ? ` — ${t.course_name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {scope === 'course' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Curso</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  >
                    <option value="">Selecione...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ) : step === 'fields' ? (
            <div className="space-y-4">
              {selectedCategory?.manual_fields.length ? (
                selectedCategory.manual_fields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        value={manualValues[field.key] || ''}
                        onChange={(e) =>
                          setManualValues((v) => ({ ...v, [field.key]: e.target.value }))
                        }
                        rows={3}
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                      />
                    ) : (
                      <input
                        type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
                        value={manualValues[field.key] || ''}
                        onChange={(e) =>
                          setManualValues((v) => ({ ...v, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                      />
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-6">
                  Esta categoria não exige campos adicionais. Clique em gerar para criar o documento
                  com os dados automáticos do aluno e da escola.
                </p>
              )}
            </div>
          ) : step === 'preview' && previewData ? (
            <div className="overflow-auto max-h-[60vh] border border-gray-200 rounded-lg">
              <div ref={previewRef}>
                <GenericCategoryDocumentTemplate data={previewData} />
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-between gap-2 bg-gray-50">
          <div>
            {step !== 'category' && step !== 'preview' && (
              <button
                type="button"
                onClick={() => {
                  if (step === 'fields') setStep('context');
                  else if (step === 'context') setStep('category');
                }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg flex items-center gap-1 text-sm"
              >
                <ChevronLeftIcon className="w-4 h-4" />
                Voltar
              </button>
            )}
            {step === 'preview' && (
              <button
                type="button"
                onClick={() => setStep('fields')}
                className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg flex items-center gap-1 text-sm"
              >
                <ChevronLeftIcon className="w-4 h-4" />
                Editar campos
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm"
            >
              Cancelar
            </button>
            {step === 'context' && (
              <button
                type="button"
                onClick={() => {
                  if (scope === 'student' && !selectedStudent) {
                    alert('Selecione um aluno.');
                    return;
                  }
                  if (scope === 'turma' && !selectedTurmaId) {
                    alert('Selecione uma turma.');
                    return;
                  }
                  if (scope === 'course' && !selectedCourseId) {
                    alert('Selecione um curso.');
                    return;
                  }
                  const hasFields = (selectedCategory?.manual_fields.length ?? 0) > 0;
                  if (hasFields) {
                    setStep('fields');
                  } else {
                    handleGeneratePreview();
                  }
                }}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm"
              >
                {(selectedCategory?.manual_fields.length ?? 0) > 0 ? 'Continuar' : 'Gerar documento'}
              </button>
            )}
            {step === 'fields' && (
              <button
                type="button"
                onClick={handleGeneratePreview}
                disabled={generating}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 text-sm flex items-center gap-2"
              >
                {selectedCategory?.template_source === 'word' ? (
                  <>
                    <ArrowDownTrayIcon className="w-4 h-4" />
                    {generating ? 'Gerando...' : 'Baixar Word preenchido'}
                  </>
                ) : (
                  <>
                    <EyeIcon className="w-4 h-4" />
                    {generating ? 'Gerando...' : 'Pré-visualizar'}
                  </>
                )}
              </button>
            )}
            {step === 'preview' && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={generating}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm flex items-center gap-2"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Baixar PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
