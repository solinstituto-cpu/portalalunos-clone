import { useState, useEffect, useRef } from 'react';
import { getCurrentUser, logGestaoAuditoria } from '../lib/storage';
import {
  getAllRecados,
  createRecado,
  updateRecado,
  getRecadoForEdit,
  deleteRecado,
  getRecadoAttachmentUrl,
  getTargetTypeLabel,
  type SchoolRecado,
  type RecadoAudience,
  type RecadoTargetType,
} from '../features/recados/recadosService';
import RecadoTargetSelector from '../features/recados/RecadoTargetSelector';
import RecadoReadStatusModal from '../features/recados/RecadoReadStatusModal';
import { MegaphoneIcon, TrashIcon, PencilSquareIcon, PaperClipIcon, CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, EyeIcon } from '@heroicons/react/24/outline';

const AUDIENCE_LABEL: Record<RecadoAudience, string> = {
  teacher: 'Professores',
  student: 'Alunos',
};

type ParsedLink = { label: string; url: string };

function parseBodyAndLinks(body: string): { text: string; links: ParsedLink[] } {
  const marker = '\n\nLinks úteis:\n';
  const idx = body.indexOf(marker);
  if (idx < 0) return { text: body, links: [] };
  const text = body.slice(0, idx).trimEnd();
  const block = body.slice(idx + marker.length);
  const links: ParsedLink[] = [];
  for (const raw of block.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith('- ')) continue;
    const rest = line.slice(2);
    const sep = rest.indexOf(': ');
    if (sep <= 0) continue;
    const label = rest.slice(0, sep).trim();
    const url = rest.slice(sep + 2).trim();
    if (/^https?:\/\//i.test(url)) links.push({ label, url });
  }
  return { text, links };
}

function normalizeTargetIds(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const p = JSON.parse(raw);
      return Array.isArray(p) ? p.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function renderTextWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//i.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline break-all text-orange-600 hover:text-orange-700"
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function Recados() {
  const [recados, setRecados] = useState<SchoolRecado[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [audience, setAudience] = useState<RecadoAudience>('teacher');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [validUntil, setValidUntil] = useState('');
  /** Valor exibido no campo "Válido até" (pt-BR dd/mm/aaaa). */
  const [validUntilInput, setValidUntilInput] = useState('');
  const [showValidUntilCalendar, setShowValidUntilCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const validUntilCalendarRef = useRef<HTMLDivElement>(null);

  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [linkItems, setLinkItems] = useState<Array<{ url: string; name: string }>>([{ url: '', name: '' }]);
  /** Anexo enviado por upload (data URL). Quando preenchido, tem prioridade sobre URL. */
  const [uploadedFile, setUploadedFile] = useState<{ dataUrl: string; name: string; size: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [openingAttachment, setOpeningAttachment] = useState<string | null>(null);

  // Novo seletor de destinatários avançado
  const [targetConfig, setTargetConfig] = useState<{ targetType: RecadoTargetType; targetIds: string[] }>({
    targetType: 'all_teachers',
    targetIds: []
  });
  
  // Modal de status de leitura
  const [readStatusModal, setReadStatusModal] = useState<{ recadoId: string; title: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'teacher' | 'student' | 'with_attachment'>('all');

  /** Edição de recado já enviado */
  const [editingId, setEditingId] = useState<string | null>(null);
  /** Anexo principal era arquivo (data URL no banco); mantém-se até o usuário substituir ou remover. */
  const [existingDataAttachment, setExistingDataAttachment] = useState<{ name: string } | null>(null);
  const [removePrimaryAttachment, setRemovePrimaryAttachment] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);

  const MAX_ATTACHMENT_MB = 30;
  const MAX_ATTACHMENT_BYTES = MAX_ATTACHMENT_MB * 1024 * 1024;

  useEffect(() => {
    loadRecados();
  }, []);

  useEffect(() => {
    if (!showValidUntilCalendar) return;
    function handleClickOutside(event: MouseEvent) {
      if (validUntilCalendarRef.current && !validUntilCalendarRef.current.contains(event.target as Node)) {
        setShowValidUntilCalendar(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showValidUntilCalendar]);

  async function loadRecados() {
    setLoading(true);
    const list = await getAllRecados();
    setRecados(list);
    setLoading(false);
  }

  function resetComposeForm() {
    setTitle('');
    setBody('');
    setValidUntil('');
    setValidUntilInput('');
    setAttachmentUrl('');
    setAttachmentName('');
    setLinkItems([{ url: '', name: '' }]);
    setUploadedFile(null);
    setTargetConfig({ targetType: 'all_teachers', targetIds: [] });
  }

  function cancelEdit() {
    setEditingId(null);
    setExistingDataAttachment(null);
    setRemovePrimaryAttachment(false);
    resetComposeForm();
  }

  function clearPrimaryAttachment() {
    setRemovePrimaryAttachment(true);
    setExistingDataAttachment(null);
    setUploadedFile(null);
    setAttachmentUrl('');
    setAttachmentName('');
    setLinkItems((prev) => {
      const rest = prev.slice(1);
      return rest.length ? rest : [{ url: '', name: '' }];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      alert('Preencha título e mensagem.');
      return;
    }
    // Validar se tipo que precisa de seleção tem itens selecionados
    const needsSelection = ['turma', 'curso', 'disciplina', 'user', 'teacher_disciplina', 'teacher_curso'].includes(targetConfig.targetType);
    if (needsSelection && targetConfig.targetIds.length === 0) {
      alert('Selecione pelo menos um destinatário.');
      return;
    }
    setSending(true);
    try {
      const user = getCurrentUser();
      const normalizedLinks = linkItems
        .map((l) => ({ url: l.url.trim(), name: l.name.trim() }))
        .filter((l) => l.url.length > 0);
      const primaryLink = !uploadedFile ? normalizedLinks[0] : null;
      const finalUrl = uploadedFile ? uploadedFile.dataUrl : (primaryLink?.url || null);
      const finalName = uploadedFile ? uploadedFile.name : (primaryLink?.name || attachmentName.trim() || null);
      const extraLinks = uploadedFile ? normalizedLinks : normalizedLinks.slice(1);
      const linksBlock = extraLinks.length > 0
        ? `\n\nLinks úteis:\n${extraLinks.map((l, i) => `- ${l.name || `Link ${i + 1}`}: ${l.url}`).join('\n')}`
        : '';
      const finalBody = `${body.trim()}${linksBlock}`;
      // Determinar audience baseado no targetType
      const isTeacherTarget = ['all_teachers', 'teacher_disciplina', 'teacher_curso'].includes(targetConfig.targetType);
      const audience = isTeacherTarget ? 'teacher' : 'student';

      if (editingId) {
        const wantPreserveDataFileAttachment =
          !uploadedFile &&
          !removePrimaryAttachment &&
          existingDataAttachment !== null &&
          !normalizedLinks[0]?.url;
        const patchAttachment = !wantPreserveDataFileAttachment;
        const updated = await updateRecado(editingId, {
          audience,
          title: title.trim(),
          body: finalBody,
          valid_until: validUntil.trim() || null,
          target_type: targetConfig.targetType,
          target_ids: targetConfig.targetIds,
          patchAttachment,
          ...(patchAttachment
            ? { attachment_url: finalUrl ?? null, attachment_name: finalName ?? null }
            : {}),
        });
        if (updated) {
          logGestaoAuditoria(
            'Edição',
            'Recados',
            `Editou recado "${title.trim()}" · público: ${AUDIENCE_LABEL[audience]} · destino: ${getTargetTypeLabel(targetConfig.targetType)}${targetConfig.targetIds.length ? ` (${targetConfig.targetIds.length} selecionado(s))` : ''}`
          );
          setRecados((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          cancelEdit();
          alert('Recado atualizado com sucesso.');
        }
      } else {
        const created = await createRecado({
          audience,
          title: title.trim(),
          body: finalBody,
          created_by: user?.id || null,
          valid_until: validUntil.trim() || null,
          attachment_url: finalUrl,
          attachment_name: finalName,
          target_type: targetConfig.targetType,
          target_ids: targetConfig.targetIds,
        });
        if (created) {
          logGestaoAuditoria(
            'Criação',
            'Recados',
            `Enviou recado "${title.trim()}" · público: ${AUDIENCE_LABEL[audience]} · destino: ${getTargetTypeLabel(targetConfig.targetType)}${targetConfig.targetIds.length ? ` (${targetConfig.targetIds.length} selecionado(s))` : ''}`
          );
          resetComposeForm();
          setRecados((prev) => [created, ...prev]);
          alert('Recado enviado com sucesso.');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar recado. Verifique o console (F12) e a tabela school_recados no Supabase.';
      console.error('Erro ao enviar recado:', err);
      alert(msg);
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir este recado?')) return;
    const rec = recados.find((r) => r.id === id);
    const ok = await deleteRecado(id);
    if (ok) {
      logGestaoAuditoria('Exclusão', 'Recados', `Excluiu recado "${rec?.title ?? id}"`);
      if (editingId === id) cancelEdit();
      setRecados((prev) => prev.filter((r) => r.id !== id));
    }
  }

  async function handleOpenAttachment(recadoId: string) {
    setOpeningAttachment(recadoId);
    try {
      const url = await getRecadoAttachmentUrl(recadoId);
      if (url) window.open(url, '_blank');
    } finally {
      setOpeningAttachment(null);
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /** Converte YYYY-MM-DD para DD/MM/YYYY (exibição pt-BR). */
  function toPtBrDate(iso: string): string {
    if (!iso || iso.length < 10) return '';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }

  /** Parse DD/MM/YYYY ou D/M/YYYY para YYYY-MM-DD. Retorna '' se inválido. */
  function parsePtBrDate(input: string): string {
    const t = input.trim();
    if (!t) return '';
    const parts = t.split('/');
    if (parts.length !== 3) return '';
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    const y = parts[2];
    if (y.length !== 4) return '';
    const year = parseInt(y, 10);
    const month = parseInt(m, 10);
    const day = parseInt(d, 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return '';
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
    return `${y}-${m}-${d}`;
  }

  async function startEdit(listRow: SchoolRecado) {
    setLoadingEdit(true);
    try {
      const full = await getRecadoForEdit(listRow.id);
      if (!full) {
        alert('Não foi possível carregar o recado para edição.');
        return;
      }
      setEditingId(full.id);
      setRemovePrimaryAttachment(false);
      setTitle(full.title);
      const parsed = parseBodyAndLinks(full.body || '');
      setBody(parsed.text);
      const attUrl = (full.attachment_url || '').trim();
      const isHttpPrimary = /^https?:\/\//i.test(attUrl);
      if (isHttpPrimary) {
        setExistingDataAttachment(null);
        setLinkItems([
          { url: attUrl, name: (full.attachment_name || '').trim() },
          ...parsed.links.map((l) => ({ url: l.url, name: l.label })),
        ]);
      } else if (attUrl) {
        setExistingDataAttachment({ name: full.attachment_name || 'Anexo' });
        const fromBody = parsed.links.map((l) => ({ url: l.url, name: l.label }));
        setLinkItems(fromBody.length ? fromBody : [{ url: '', name: '' }]);
      } else {
        setExistingDataAttachment(null);
        const fromBody = parsed.links.map((l) => ({ url: l.url, name: l.label }));
        setLinkItems(fromBody.length ? fromBody : [{ url: '', name: '' }]);
      }
      setUploadedFile(null);
      setAttachmentUrl('');
      setAttachmentName('');
      if (full.valid_until) {
        const iso = full.valid_until.slice(0, 10);
        setValidUntil(iso);
        setValidUntilInput(toPtBrDate(iso));
      } else {
        setValidUntil('');
        setValidUntilInput('');
      }
      const tt = full.target_type || (full.audience === 'teacher' ? 'all_teachers' : 'all_students');
      setTargetConfig({ targetType: tt, targetIds: normalizeTargetIds(full.target_ids) });
    } catch (e) {
      console.error(e);
      alert(
        'Erro ao carregar o recado. Se o anexo for muito grande, tente outra rede ou contate o suporte.'
      );
    } finally {
      setLoadingEdit(false);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredRecados = recados.filter((r) => {
      if (quickFilter === 'teacher' && r.audience !== 'teacher') return false;
      if (quickFilter === 'student' && r.audience !== 'student') return false;
      if (quickFilter === 'with_attachment' && !r.attachment_name) return false;
      if (!normalizedSearch) return true;
      
        const parsed = parseBodyAndLinks(r.body || '');
        const haystack = [
          r.title,
          parsed.text,
          getTargetTypeLabel(r.target_type),
          r.attachment_name || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedSearch);
    });

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      alert(`Arquivo muito grande. Máximo ${MAX_ATTACHMENT_MB} MB.`);
      e.target.value = '';
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedFile({ dataUrl: reader.result as string, name: file.name, size: file.size });
      setRemovePrimaryAttachment(false);
      setExistingDataAttachment(null);
      setUploading(false);
    };
    reader.onerror = () => {
      alert('Erro ao ler o arquivo.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
        <MegaphoneIcon className="w-8 h-8 text-orange-500" />
        Recados
      </h1>
      <p className="text-gray-600 mt-1">
        Envie mensagens para professores ou alunos. Eles verão os recados no portal (menu Recados).
      </p>

      <form onSubmit={handleSubmit} className="mt-8 p-6 bg-white rounded-xl shadow border border-orange-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            {editingId ? 'Editar recado' : 'Novo recado'}
          </h2>
          <div className="flex items-center gap-2">
            {loadingEdit && <span className="text-sm text-gray-500">Carregando…</span>}
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={sending}
                className="text-sm px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar edição
              </button>
            )}
          </div>
        </div>
        <fieldset disabled={loadingEdit || sending} className="space-y-4 min-w-0 border-0 p-0 m-0 disabled:opacity-60">
          {/* Seletor de destinatários avançado */}
          <RecadoTargetSelector 
            value={targetConfig}
            onChange={setTargetConfig}
          />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Reunião pedagógica"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              maxLength={500}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Digite o recado..."
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
          <div className="relative" ref={validUntilCalendarRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Válido até (opcional)</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={validUntilInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  setValidUntilInput(raw);
                  const iso = parsePtBrDate(raw);
                  setValidUntil(iso);
                  if (iso) setValidUntilInput(toPtBrDate(iso));
                }}
                onFocus={() => {
                  setShowValidUntilCalendar(true);
                  if (validUntil) setCalendarMonth(new Date(validUntil.slice(0, 10)));
                }}
                placeholder="dd/mm/aaaa"
                maxLength={10}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => {
                  setShowValidUntilCalendar((v) => !v);
                  if (!showValidUntilCalendar && validUntil) setCalendarMonth(new Date(validUntil.slice(0, 10)));
                }}
                className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                title="Abrir calendário"
              >
                <CalendarDaysIcon className="w-5 h-5" />
              </button>
            </div>
            {showValidUntilCalendar && (
              <div className="absolute left-0 top-full z-20 mt-1 p-3 bg-white border border-gray-200 rounded-xl shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1))}
                    className="p-1 rounded hover:bg-gray-100"
                  >
                    <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
                  </button>
                  <span className="text-sm font-semibold text-gray-800">
                    {calendarMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1))}
                    className="p-1 rounded hover:bg-gray-100"
                  >
                    <ChevronRightIcon className="w-5 h-5 text-gray-600" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((w) => (
                    <div key={w} className="py-1 text-gray-500 font-medium">{w}</div>
                  ))}
                  {(() => {
                    const y = calendarMonth.getFullYear();
                    const m = calendarMonth.getMonth();
                    const first = new Date(y, m, 1);
                    const last = new Date(y, m + 1, 0);
                    const startPad = first.getDay();
                    const daysInMonth = last.getDate();
                    const cells: (number | null)[] = [];
                    for (let i = 0; i < startPad; i++) cells.push(null);
                    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                    const selectedY = validUntil ? parseInt(validUntil.slice(0, 4), 10) : null;
                    const selectedM = validUntil ? parseInt(validUntil.slice(5, 7), 10) - 1 : null;
                    const selectedD = validUntil ? parseInt(validUntil.slice(8, 10), 10) : null;
                    const today = new Date();
                    return cells.map((d, i) => {
                      if (d === null) return <div key={`e-${i}`} />;
                      const isSelected = selectedY === y && selectedM === m && selectedD === d;
                      const isToday = today.getFullYear() === y && today.getMonth() === m && today.getDate() === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                            setValidUntil(iso);
                            setValidUntilInput(toPtBrDate(iso));
                            setShowValidUntilCalendar(false);
                          }}
                          className={`w-8 h-8 rounded text-sm ${
                            isSelected ? 'bg-orange-500 text-white' : isToday ? 'bg-orange-100 text-orange-800' : 'hover:bg-gray-100 text-gray-800'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    });
                  })()}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setValidUntil('');
                    setValidUntilInput('');
                    setShowValidUntilCalendar(false);
                  }}
                  className="mt-2 w-full py-1.5 text-xs text-gray-500 hover:text-gray-700 border-t border-gray-100"
                >
                  Limpar data
                </button>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-1">Após esta data o recado deixa de aparecer para alunos/professores.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Anexo (opcional)</label>
            <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              {existingDataAttachment && (
                <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Este recado tem um <strong>anexo em arquivo</strong> ({existingDataAttachment.name}). Ele continua
                  ativo até você enviar outro arquivo, definir um link principal ou usar o botão abaixo para remover.
                </p>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Enviar arquivo</label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer">
                    <span className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                      <PaperClipIcon className="w-4 h-4" />
                      {uploading ? 'Carregando...' : 'Escolher arquivo'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.gif,.webp"
                      className="sr-only"
                      onChange={handleFileSelect}
                      disabled={uploading}
                    />
                  </label>
                  {uploadedFile && (
                    <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                      <span title={uploadedFile.name}>{uploadedFile.name.length > 28 ? uploadedFile.name.slice(0, 25) + '…' : uploadedFile.name}</span>
                      <span className="text-gray-400">({formatFileSize(uploadedFile.size)})</span>
                      <button
                        type="button"
                        onClick={() => setUploadedFile(null)}
                        className="text-red-600 hover:text-red-800 text-xs font-medium"
                      >
                        Remover
                      </button>
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">Máximo {MAX_ATTACHMENT_MB} MB. PDF, Word, Excel, imagens.</p>
              </div>
              <div className="border-t border-gray-200 pt-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="block text-xs font-medium text-gray-600">Ou usar link(s)</span>
                  <button
                    type="button"
                    onClick={() => setLinkItems((prev) => [...prev, { url: '', name: '' }])}
                    className="text-xs px-2 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50"
                    disabled={!!uploadedFile}
                  >
                    + Adicionar link
                  </button>
                </div>
                <div className="space-y-2">
                  {linkItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
                      <input
                        type="url"
                        value={item.url}
                        onChange={(e) => {
                          const value = e.target.value;
                          setLinkItems((prev) => prev.map((x, i) => (i === idx ? { ...x, url: value } : x)));
                          if (idx === 0) {
                            setAttachmentUrl(value);
                            if (value.trim()) setRemovePrimaryAttachment(false);
                          }
                        }}
                        placeholder="https://..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        disabled={!!uploadedFile}
                      />
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => {
                          const value = e.target.value;
                          setLinkItems((prev) => prev.map((x, i) => (i === idx ? { ...x, name: value } : x)));
                          if (idx === 0) {
                            setAttachmentName(value);
                            if (item.url.trim()) setRemovePrimaryAttachment(false);
                          }
                        }}
                        placeholder="Nome do link (ex: Conteúdo programático)"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        disabled={!!uploadedFile}
                      />
                      {linkItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLinkItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="px-2 py-2 text-xs rounded border border-red-200 text-red-600 hover:bg-red-50"
                          disabled={!!uploadedFile}
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {uploadedFile && (
                  <p className="text-xs text-amber-600 mt-1">O link fica desativado enquanto houver arquivo enviado. Remova o arquivo para usar o link.</p>
                )}
              </div>
            </div>
          </div>
          {editingId &&
            (existingDataAttachment !== null ||
              !!linkItems[0]?.url?.trim() ||
              !!uploadedFile) && (
              <button
                type="button"
                onClick={clearPrimaryAttachment}
                className="text-sm px-3 py-2 rounded-lg border border-amber-300 text-amber-900 hover:bg-amber-50"
              >
                Remover anexo / link principal
              </button>
            )}
          <button
            type="submit"
            disabled={sending}
            className="px-6 py-2.5 btn-primary-dynamic rounded-lg disabled:opacity-50 font-medium"
          >
            {sending
              ? editingId
                ? 'Salvando...'
                : 'Enviando...'
              : editingId
                ? 'Salvar alterações'
                : 'Enviar recado'}
          </button>
        </fieldset>
      </form>

      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-gray-800">Recados enviados</h2>
          <div className="w-full sm:w-80">
            <label className="block text-xs font-medium text-gray-600 mb-1">Filtrar recados</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite título, mensagem ou destino..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => setQuickFilter('all')}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              quickFilter === 'all'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setQuickFilter('teacher')}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              quickFilter === 'teacher'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            Professores
          </button>
          <button
            type="button"
            onClick={() => setQuickFilter('student')}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              quickFilter === 'student'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            Alunos
          </button>
          <button
            type="button"
            onClick={() => setQuickFilter('with_attachment')}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              quickFilter === 'with_attachment'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            Com anexo
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" />
          </div>
        ) : recados.length === 0 ? (
          <p className="text-gray-500 py-6">Nenhum recado ainda.</p>
        ) : filteredRecados.length === 0 ? (
          <p className="text-gray-500 py-6">Nenhum recado encontrado para o filtro informado.</p>
        ) : (
          <ul className="space-y-4">
            {filteredRecados.map((r) => (
              <li
                key={r.id}
                className={`p-4 bg-white rounded-xl border shadow-sm flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${
                  editingId === r.id ? 'border-orange-400 ring-1 ring-orange-200' : 'border-gray-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  {(() => {
                    const parsed = parseBodyAndLinks(r.body || '');
                    return (
                      <>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-block px-2 py-0.5 text-xs font-medium rounded bg-orange-100 text-orange-800">
                      {getTargetTypeLabel(r.target_type)}
                    </span>
                    {r.target_ids && r.target_ids.length > 0 && (
                      <span className="text-xs text-gray-500">
                        ({r.target_ids.length} {r.target_ids.length === 1 ? 'selecionado' : 'selecionados'})
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-800">{r.title}</h3>
                  <p className="text-gray-600 text-sm mt-1 whitespace-pre-wrap">{renderTextWithLinks(parsed.text)}</p>
                  {parsed.links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {parsed.links.map((l, i) => (
                        <a
                          key={`${l.url}-${i}`}
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium border bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100"
                        >
                          🔗 {l.label || `Link ${i + 1}`}
                        </a>
                      ))}
                    </div>
                  )}
                  {r.valid_until && (
                    <p className="text-amber-600 text-xs mt-1">Válido até: {new Date(r.valid_until).toLocaleDateString('pt-BR')}</p>
                  )}
                  {r.attachment_name && (
                    <p className="text-gray-600 text-sm mt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenAttachment(r.id)}
                        disabled={openingAttachment === r.id}
                        className="inline-flex items-center gap-1 text-orange-600 hover:underline disabled:opacity-50"
                      >
                        <PaperClipIcon className="w-4 h-4" />
                        {openingAttachment === r.id ? 'Abrindo...' : (r.attachment_name || 'Anexo')}
                      </button>
                    </p>
                  )}
                  <p className="text-gray-400 text-xs mt-2">{formatDate(r.created_at)}</p>
                      </>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void startEdit(r)}
                    disabled={sending || loadingEdit}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-40"
                    title="Editar"
                  >
                    <PencilSquareIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadStatusModal({ recadoId: r.id, title: r.title })}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Ver quem leu"
                  >
                    <EyeIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Excluir"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Modal de status de leitura */}
      <RecadoReadStatusModal
        recadoId={readStatusModal?.recadoId || ''}
        recadoTitle={readStatusModal?.title || ''}
        isOpen={!!readStatusModal}
        onClose={() => setReadStatusModal(null)}
      />    </div>
  );
}