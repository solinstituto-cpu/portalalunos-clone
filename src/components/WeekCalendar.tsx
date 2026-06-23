import { useState, useRef } from 'react';
import type { EventItem } from '../lib/storage';
import { isLessonCancelled } from '../lib/lessonCancelled';

export type CalendarEvent = EventItem & {
  teacherName?: string;
  disciplinaName?: string;
  courseName?: string;
  turmaName?: string;
  turmaId?: string;
  meetLink?: string;
  recordingLink?: string;
  /** Cor do curso (hex) para o card na agenda */
  courseColor?: string | null;
};

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  x.setDate(x.getDate() + diff);
  x.setHours(0,0,0,0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addMonths(d: Date, n: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

/** Seg = 0, Dom = 6 (para grade mensal alinhada à semana) */
function getDayMondayFirst(d: Date) {
  const day = d.getDay();
  return day === 0 ? 6 : day - 1;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

const typeColors: Record<string, string> = {
  online: 'bg-blue-500',
  presencial: 'bg-green-500',
  hibrido: 'bg-purple-500'
};

const typeLabels: Record<string, string> = {
  online: 'Online',
  presencial: 'Presencial',
  hibrido: 'Híbrido'
};

function eventDetails(event: CalendarEvent, getEventStudentNames?: (event: CalendarEvent) => string[]) {
  const parts = [];
  if (event.teacherName) parts.push(`Professor: ${event.teacherName}`);
  if (event.disciplinaName) parts.push(`Disciplina: ${event.disciplinaName}`);
  if (event.courseName) parts.push(`Curso: ${event.courseName}`);
  if (event.turmaName) parts.push(`Turma: ${event.turmaName}`);
  if (event.meetLink) parts.push('Link: ' + event.meetLink);
  const names = getEventStudentNames?.(event);
  if (names?.length) parts.push('Alunos:\n' + names.join('\n'));
  return parts.join('\n');
}

/** Cor de fundo do card: prioridade cor do curso > tipo (hibrido/presencial/online) */
function eventCardStyle(event: CalendarEvent): { className: string; style?: React.CSSProperties } {
  if (event.courseColor && /^#[0-9A-Fa-f]{6}$/.test(event.courseColor)) {
    return { className: '', style: { backgroundColor: event.courseColor } };
  }
  return { className: typeColors[event.type] || 'bg-purple-500', style: undefined };
}

function openMeetLink(e: React.MouseEvent, url: string) {
  e.preventDefault();
  e.stopPropagation();
  window.open(url, '_blank', 'noopener,noreferrer');
}

const portalChipButtonClass =
  'pointer-events-auto inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold shadow-[0_2px_8px_rgba(0,0,0,0.35)] ring-2 ring-white border cursor-pointer shrink-0';

const portalChipCompactClass =
  'pointer-events-auto inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold shadow-sm ring-1 ring-white/90 border cursor-pointer shrink-0 max-w-full';

/** Botão de link da aula — no portal usa fundo branco/sky para contraste no card colorido */
function MeetLinkButton({
  meetLink,
  portalMode,
  variant = 'card',
  compact = false,
}: {
  meetLink?: string;
  portalMode: boolean;
  variant?: 'card' | 'inline' | 'chip';
  compact?: boolean;
}) {
  const url = meetLink?.trim();
  if (!url) return null;

  if (variant === 'inline') {
    return (
      <button
        type="button"
        className={
          portalMode
            ? 'inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 text-white shadow-md hover:bg-sky-700 ring-2 ring-sky-200 border-0 cursor-pointer'
            : 'inline-flex items-center gap-1 mt-1 text-sm text-blue-600 hover:text-blue-800 hover:underline bg-transparent border-0 cursor-pointer p-0'
        }
        title="Abrir link da aula"
        onClick={(e) => openMeetLink(e, url)}
      >
        🔗 Abrir link da aula
      </button>
    );
  }

  if (variant === 'chip') {
    const cls = compact ? portalChipCompactClass : portalChipButtonClass;
    return (
      <button
        type="button"
        className={`${cls} bg-white text-sky-800 hover:bg-sky-50 hover:text-sky-900 border-sky-200/80`}
        title="Abrir link da aula"
        onClick={(e) => openMeetLink(e, url)}
      >
        <span aria-hidden>🔗</span>
        <span className="truncate">Link</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={
        portalMode
          ? `absolute bottom-1.5 right-1.5 z-10 ${portalChipButtonClass} bg-white text-sky-800 hover:bg-sky-50 hover:text-sky-900 border-sky-200/80`
          : 'absolute bottom-1 right-1 p-1 bg-white/25 hover:bg-white/40 rounded text-xs'
      }
      title="Abrir link da aula"
      onClick={(e) => openMeetLink(e, url)}
    >
      {portalMode ? (
        <>
          <span aria-hidden>🔗</span>
          <span>Link</span>
        </>
      ) : (
        '🔗'
      )}
    </button>
  );
}

function PortalStudentsButton({
  onClick,
  compact = false,
}: {
  onClick: (e: React.MouseEvent) => void;
  compact?: boolean;
}) {
  const cls = compact ? portalChipCompactClass : portalChipButtonClass;
  return (
    <button
      type="button"
      className={`${cls} bg-white text-violet-900 hover:bg-violet-50 border-violet-200/80`}
      title="Ver lista completa de alunos"
      onClick={onClick}
    >
      <span aria-hidden>👥</span>
      <span className="truncate">Alunos</span>
    </button>
  );
}

function openRecordingLink(e: React.MouseEvent, url: string) {
  e.preventDefault();
  e.stopPropagation();
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Botão de gravação da aula — análogo ao MeetLinkButton, em verde (emerald). */
function RecordingLinkButton({
  recordingLink,
  portalMode,
  variant = 'card',
  compact = false,
}: {
  recordingLink?: string;
  portalMode: boolean;
  variant?: 'card' | 'inline' | 'chip';
  compact?: boolean;
}) {
  const url = recordingLink?.trim();
  if (!url) return null;

  if (variant === 'inline') {
    return (
      <button
        type="button"
        className={
          portalMode
            ? 'inline-flex items-center gap-1.5 mt-2 ml-3 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white shadow-md hover:bg-emerald-700 ring-2 ring-emerald-200 border-0 cursor-pointer'
            : 'inline-flex items-center gap-1 mt-1 ml-3 text-sm text-emerald-600 hover:text-emerald-800 hover:underline bg-transparent border-0 cursor-pointer p-0'
        }
        title="Assistir a gravação desta aula"
        onClick={(e) => openRecordingLink(e, url)}
      >
        🎬 Link gravação da aula
      </button>
    );
  }

  if (variant === 'chip') {
    const cls = compact ? portalChipCompactClass : portalChipButtonClass;
    return (
      <button
        type="button"
        className={`${cls} bg-white text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900 border-emerald-200/80`}
        title="Assistir a gravação desta aula"
        onClick={(e) => openRecordingLink(e, url)}
      >
        <span aria-hidden>🎬</span>
        <span className="truncate">Gravação</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={
        portalMode
          ? `absolute bottom-1.5 right-1.5 z-10 ${portalChipButtonClass} bg-white text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900 border-emerald-200/80`
          : 'absolute bottom-1 right-1 p-1 bg-white/25 hover:bg-white/40 rounded text-xs'
      }
      title="Assistir a gravação desta aula"
      onClick={(e) => openRecordingLink(e, url)}
    >
      {portalMode ? (
        <>
          <span aria-hidden>🎬</span>
          <span>Gravação</span>
        </>
      ) : (
        '🎬'
      )}
    </button>
  );
}

function PortalCardActionBar({
  event,
  hasLink,
  hasRecording,
  getEventStudentNames,
  onStudentsClick,
  layout = 'inline',
  compact = false,
}: {
  event: CalendarEvent;
  hasLink: boolean;
  hasRecording: boolean;
  getEventStudentNames?: (event: CalendarEvent) => string[];
  onStudentsClick?: (e: React.MouseEvent, event: CalendarEvent) => void;
  layout?: 'inline' | 'overlay';
  compact?: boolean;
}) {
  const showStudents = Boolean(getEventStudentNames && onStudentsClick);
  if (!hasLink && !hasRecording && !showStudents) return null;

  const barClass =
    layout === 'overlay'
      ? 'absolute bottom-1.5 left-1.5 right-1.5 z-10 flex justify-end items-center gap-1 flex-wrap pointer-events-none'
      : 'mt-auto pt-1 flex justify-end items-center gap-1 flex-wrap shrink-0 border-t border-white/25';

  return (
    <div className={barClass}>
      {showStudents && (
        <PortalStudentsButton
          compact={compact}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onStudentsClick?.(e, event);
          }}
        />
      )}
      {hasLink && (
        <MeetLinkButton meetLink={event.meetLink} portalMode compact={compact} variant="chip" />
      )}
      {hasRecording && (
        <RecordingLinkButton recordingLink={event.recordingLink} portalMode compact={compact} variant="chip" />
      )}
    </div>
  );
}

type CalendarEventCardProps = {
  event: CalendarEvent;
  density: 'week' | 'month';
  portalMode: boolean;
  draggable: boolean;
  getEventStudentNames?: (event: CalendarEvent) => string[];
  onFrequencia?: (event: CalendarEvent) => void;
  onEdit?: (event: CalendarEvent) => void;
  onDelete?: (id: string) => void;
  statusLabels: Record<string, string>;
  statusColors: Record<string, string>;
  onCardClick: (event: CalendarEvent) => void;
  onPortalStudentsClick: (e: React.MouseEvent, event: CalendarEvent) => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
};

function CalendarEventCard({
  event,
  density,
  portalMode,
  draggable,
  getEventStudentNames,
  onFrequencia,
  onEdit,
  onDelete,
  statusLabels,
  statusColors,
  onCardClick,
  onPortalStudentsClick,
  onDragStart,
  onDragEnd,
}: CalendarEventCardProps) {
  const isMonth = density === 'month';
  const start = new Date(event.start);
  const end = new Date(event.end);
  const hasLink = Boolean(event.meetLink?.trim());
  const hasRecording = Boolean(event.recordingLink?.trim());
  const titleFull = [
    event.title,
    isMonth ? formatTime(start) : `${formatTime(start)} - ${formatTime(end)}`,
    eventDetails(event, getEventStudentNames),
  ]
    .filter(Boolean)
    .join('\n');
  const cardStyle = eventCardStyle(event);
  const statusKey = String(event.status || 'agendado');
  const statusLabel = statusLabels[statusKey] || statusKey;
  const statusColor = /^#[0-9A-Fa-f]{6}$/.test(statusColors[statusKey] || '')
    ? statusColors[statusKey]
    : '#ffffff';

  const isPortalWeek = portalMode && !isMonth;
  const isPortalMonth = portalMode && isMonth;
  const titleClass = isPortalWeek
    ? 'text-[11px] leading-tight'
    : isMonth
      ? 'text-[11px] leading-snug'
      : 'text-[13px] leading-snug';
  const metaClass = isMonth ? 'text-[10px] leading-snug' : 'text-[12px] leading-snug';
  const subMetaClass = isMonth ? 'text-[10px] leading-snug' : 'text-[11px] leading-snug';
  const timeRowClass = isPortalWeek ? 'text-[10px] leading-tight' : isMonth ? 'text-[10px] mt-0.5' : 'text-[11px] mt-0.5';
  const statusBadgeClass = isMonth
    ? 'inline-flex items-center rounded-full px-1 py-0.5 text-[9px] font-semibold leading-none'
    : 'inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none';
  const actionBtnClass = isMonth
    ? 'p-1 rounded text-[10px] font-medium'
    : 'p-1.5 rounded text-xs font-medium';

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`min-w-0 overflow-hidden rounded text-white cursor-pointer group relative hover:opacity-90 ${
        isLessonCancelled(event) ? 'opacity-75 ring-2 ring-red-300/80' : ''
      } ${
        portalMode
          ? `flex flex-col ${isMonth ? 'p-1.5 min-h-[64px]' : 'p-1.5 min-h-[4.75rem]'}`
          : isMonth
            ? 'p-1.5 min-h-[58px]'
            : 'p-2 min-h-[52px]'
      } ${!portalMode && isMonth ? 'pb-8' : ''} ${draggable ? 'cursor-grab active:cursor-grabbing' : ''} ${cardStyle.className}`}
      style={cardStyle.style}
      onClick={() => onCardClick(event)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCardClick(event);
        }
      }}
      title={titleFull}
    >
      <div className={portalMode ? 'min-w-0 flex-1 flex flex-col gap-0.5 overflow-hidden' : undefined}>
        <div className={`font-medium truncate ${titleClass}`}>{event.title}</div>
        {!isPortalWeek && event.teacherName && (
          <div className={`opacity-95 truncate ${metaClass}`}>{event.teacherName}</div>
        )}
        {!isPortalWeek && event.disciplinaName && (
          <div className={`opacity-90 truncate ${subMetaClass}`}>
            {event.disciplinaName}
            {event.courseName ? ` • ${event.courseName}` : ''}
          </div>
        )}
        {isPortalMonth && event.disciplinaName && (
          <div className={`opacity-90 truncate text-[10px] leading-tight`}>{event.disciplinaName}</div>
        )}
        <div className={`opacity-90 flex items-center gap-1 min-w-0 ${timeRowClass}`}>
          <span className="shrink-0">{formatTime(start)}</span>
          {!isPortalWeek && !isMonth && (
            <>
              <span className="opacity-90 shrink-0">–</span>
              <span className="shrink-0 truncate">{formatTime(end)}</span>
            </>
          )}
          <span className="opacity-90 shrink-0">•</span>
          <span className="truncate">{typeLabels[event.type] || event.type || 'Presencial'}</span>
          {!portalMode && (
            <>
              <span className="opacity-90 shrink-0">•</span>
              <span
                className={statusBadgeClass}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  color: statusColor,
                  border: `1px solid ${statusColor}66`,
                }}
              >
                {statusLabel}
              </span>
            </>
          )}
        </div>
      </div>
      {portalMode ? (
        <PortalCardActionBar
          event={event}
          hasLink={hasLink}
          hasRecording={hasRecording}
          getEventStudentNames={getEventStudentNames}
          onStudentsClick={onPortalStudentsClick}
          layout="inline"
          compact={isPortalWeek}
        />
      ) : (
        hasLink && <MeetLinkButton meetLink={event.meetLink} portalMode={false} variant="card" />
      )}
      {!portalMode && hasRecording && (
        <button
          type="button"
          className={`absolute p-1 bg-white/25 hover:bg-white/40 rounded text-xs ${
            isMonth ? 'bottom-1 right-6' : 'bottom-1 right-7'
          }`}
          title="Link gravação da aula"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (event.recordingLink) window.open(event.recordingLink, '_blank', 'noopener,noreferrer');
          }}
        >
          🎬
        </button>
      )}
      {!portalMode && (
        <div
          className={`absolute flex gap-0.5 ${
            isMonth
              ? 'top-0.5 right-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
              : 'top-1 right-1 opacity-0 group-hover:opacity-100'
          }`}
        >
          {onFrequencia && (
            <button
              type="button"
              disabled={isLessonCancelled(event)}
              className={`${actionBtnClass} ${
                isLessonCancelled(event)
                  ? 'opacity-40 cursor-not-allowed bg-white/15'
                  : 'bg-white/25 hover:bg-white/40'
              }`}
              title={isLessonCancelled(event) ? 'Aula cancelada — frequência indisponível' : 'Alunos e frequência'}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isLessonCancelled(event)) onFrequencia(event);
              }}
            >
              {isMonth ? '👥' : '👥 Alunos'}
            </button>
          )}
          <button
            type="button"
            className={`${actionBtnClass} bg-white/25 hover:bg-white/40`}
            title="Editar"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onEdit?.(event);
            }}
          >
            {isMonth ? '✏️' : '✏️ Editar'}
          </button>
          <button
            type="button"
            className={`${actionBtnClass} bg-white/25 hover:bg-red-500/80`}
            title="Excluir"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete?.(event.id);
            }}
          >
            {isMonth ? '🗑️' : '🗑️ Excluir'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function WeekCalendar({
  events,
  weekStart,
  onPrev,
  onNext,
  onJumpToDate,
  onAdd,
  onEdit,
  onDelete,
  onFrequencia,
  getEventStudentNames,
  onEventDrop,
  compact = false,
  startHour = 7,
  endHour = 22,
  statusLabels = {},
  statusColors = {},
  /** Portal professor/aluno: card limpo, sem status nem botões de gestão */
  portalMode = false,
  /** Clique no card (portal); se omitido no portal, usa onEdit */
  onEventClick,
}: {
  events: CalendarEvent[];
  weekStart?: Date;
  onPrev: () => void;
  onNext: () => void;
  onJumpToDate?: (date: Date) => void;
  onAdd: (day: Date) => void;
  onEdit?: (event: CalendarEvent) => void;
  onDelete?: (id: string) => void;
  /** Abrir lista de alunos e frequência desta aula (só aparece se informado) */
  onFrequencia?: (event: CalendarEvent) => void;
  /** Retorna os nomes dos alunos da turma do evento para exibir no tooltip ao passar o mouse */
  getEventStudentNames?: (event: CalendarEvent) => string[];
  /** Clique no card no modo portal (ex.: abrir lista de alunos) */
  onEventClick?: (event: CalendarEvent) => void;
  /** Chamado ao soltar um evento em outro dia (arrastar e soltar); altera a data do evento */
  onEventDrop?: (eventId: string, targetDay: Date) => void;
  compact?: boolean;
  /** Hora inicial do calendário (0-24). Default 7. */
  startHour?: number;
  /** Hora final do calendário (inclusiva). Default 22 (exibe até 22h). */
  endHour?: number;
  /** Rótulos dos status (ex.: agendado -> Agendada). */
  statusLabels?: Record<string, string>;
  /** Cores dos status em hex (ex.: agendado -> #f59e0b). */
  statusColors?: Record<string, string>;
  portalMode?: boolean;
}) {
  const isDraggingRef = useRef(false);

  const handleEventCardClick = (event: CalendarEvent) => {
    if (isDraggingRef.current) return;
    if (portalMode) {
      if (onEventClick) onEventClick(event);
      else onEdit?.(event);
      return;
    }
    onEdit?.(event);
  };

  const handlePortalStudentsClick = (e: React.MouseEvent, event: CalendarEvent) => {
    e.stopPropagation();
    if (onEventClick) onEventClick(event);
    else if (onFrequencia) onFrequencia(event);
  };
  const [viewMode, setViewMode] = useState<'week' | 'list' | 'month'>('week');
  const [monthStart, setMonthStart] = useState<Date>(() => startOfMonth(weekStart || new Date()));
  const base = weekStart ? startOfWeek(weekStart) : startOfWeek(new Date());
  const [jumpMonth, setJumpMonth] = useState<string>(() => {
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });
  const days = Array.from({ length: 7 }, (_, i) => addDays(base, i));
  const length = Math.max(1, (endHour - startHour + 1) || 14);
  const hours = Array.from({ length }, (_, i) => (startHour + i).toString().padStart(2, '0') + ':00');
  const today = new Date();
  today.setHours(0,0,0,0);

  // Grade do mês: 6 semanas x 7 dias (seg–dom)
  const monthGridDays = (() => {
    const first = startOfMonth(monthStart);
    const skip = getDayMondayFirst(first);
    const start = addDays(first, -skip);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  })();

  function getEventsForDay(day: Date) {
    return events.filter(e => {
      const start = new Date(e.start);
      const end = new Date(e.end);
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      return start <= dayEnd && end >= dayStart;
    }).sort((a,b) => a.start - b.start);
  }

  function getWeekEvents() {
    const weekEnd = addDays(base, 7);
    return events.filter(e => {
      const start = new Date(e.start);
      return start >= base && start < weekEnd;
    }).sort((a,b) => a.start - b.start);
  }

  function isToday(d: Date) {
    return d.toDateString() === today.toDateString();
  }

  function jumpToSelectedMonth() {
    if (!jumpMonth) return;
    const [yearStr, monthStr] = jumpMonth.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return;

    const targetDate = new Date(year, month - 1, 1);
    const targetWeekStart = startOfWeek(targetDate);
    setMonthStart(startOfMonth(targetDate));

    if (onJumpToDate) {
      onJumpToDate(targetWeekStart);
      return;
    }

    // Fallback para telas antigas: navega semana a semana automaticamente.
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const diffWeeks = Math.round((targetWeekStart.getTime() - base.getTime()) / msPerWeek);
    if (diffWeeks > 0) {
      for (let i = 0; i < diffWeeks; i++) onNext();
    } else if (diffWeeks < 0) {
      for (let i = 0; i < Math.abs(diffWeeks); i++) onPrev();
    }
  }

  // View: Lista compacta
  if (viewMode === 'list') {
    const weekEvents = getWeekEvents();
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        {/* Header compacto */}
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b">
          <button onClick={onPrev} className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm">
            ← Anterior
          </button>
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-800 text-sm">
              {days[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} - {days[6].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
            <div className="flex items-center gap-1">
              <input
                type="month"
                value={jumpMonth}
                onChange={(e) => setJumpMonth(e.target.value)}
                className="px-2 py-1 text-xs border border-gray-300 rounded bg-white text-gray-700"
                aria-label="Ir para mês e ano"
                title="Ir direto para mês/ano"
              />
              <button
                type="button"
                onClick={jumpToSelectedMonth}
                className="px-2 py-1 text-xs rounded bg-gray-700 text-white hover:bg-gray-800"
                title="Ir para o mês selecionado"
              >
                Ir
              </button>
            </div>
            <div className="flex bg-gray-200 rounded p-0.5">
              <button onClick={() => setViewMode('week')} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Semana</button>
              <button onClick={() => { setViewMode('month'); setMonthStart(startOfMonth(base)); }} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Mês</button>
              <button className="px-2 py-1 text-xs rounded bg-white text-gray-800 shadow-sm">Lista</button>
            </div>
          </div>
          <button onClick={onNext} className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm">
            Próxima →
          </button>
        </div>

        {/* Lista de eventos */}
        <div className="max-h-[400px] overflow-y-auto">
          {weekEvents.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              Nenhum evento nesta semana
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {weekEvents.map(event => {
                const start = new Date(event.start);
                const end = new Date(event.end);
                const hasLink = event.meetLink?.trim();
                const statusKey = String(event.status || 'agendado');
                const statusLabel = statusLabels[statusKey] || statusKey;
                const statusColor = /^#[0-9A-Fa-f]{6}$/.test(statusColors[statusKey] || '')
                  ? statusColors[statusKey]
                  : '#64748b';
                return (
                  <div 
                    key={event.id} 
                    className="flex items-center gap-3 px-4 py-4 hover:bg-gray-50 cursor-pointer group"
                    onClick={() => handleEventCardClick(event)}
                  >
                    <div className="flex-shrink-0 w-16 text-center">
                      <div className="text-sm text-gray-500">{start.toLocaleDateString('pt-BR', { weekday: 'short' })}</div>
                      <div className="font-semibold text-gray-800 text-lg">{start.getDate()}</div>
                    </div>
                    <div className={`w-1.5 min-h-[4rem] rounded ${eventCardStyle(event).className}`} style={eventCardStyle(event).style} />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-800 text-base">{event.title}</div>
                      <div className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{formatTime(start)} - {formatTime(end)}</span>
                        <span>|</span>
                        <span>{typeLabels[event.type]}</span>
                        {!portalMode && (
                          <span
                            className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none"
                            style={{
                              backgroundColor: 'rgba(255, 255, 255, 0.92)',
                              color: statusColor,
                              border: `1px solid ${statusColor}55`
                            }}
                          >
                            {statusLabel}
                          </span>
                        )}
                      </div>
                      {(event.teacherName || event.disciplinaName || event.courseName) && (
                        <div className="text-sm text-gray-600 mt-1.5 space-y-0.5">
                          {event.teacherName && <div>Professor: {event.teacherName}</div>}
                          {event.disciplinaName && <div>Disciplina: {event.disciplinaName}</div>}
                          {event.courseName && <div>Curso: {event.courseName}</div>}
                        </div>
                      )}
                      <MeetLinkButton meetLink={event.meetLink} portalMode={portalMode} variant="inline" />
                      {portalMode && getEventStudentNames && (onEventClick || onFrequencia) && (
                        <PortalStudentsButton
                          onClick={(e) => handlePortalStudentsClick(e, event)}
                        />
                      )}
                      <RecordingLinkButton recordingLink={event.recordingLink} portalMode={portalMode} variant="inline" />
                    </div>
                    {!portalMode && (
                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 flex-shrink-0">
                        {onFrequencia && (
                          <button
                            type="button"
                            disabled={isLessonCancelled(event)}
                            onClick={(e) => { e.stopPropagation(); if (!isLessonCancelled(event)) onFrequencia(event); }}
                            className={`p-1 rounded text-xs ${isLessonCancelled(event) ? 'opacity-40 cursor-not-allowed' : 'hover:bg-gray-200'}`}
                            title={isLessonCancelled(event) ? 'Aula cancelada — frequência indisponível' : 'Alunos e frequência'}
                          >👥</button>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); onEdit?.(event); }} className="p-1 hover:bg-gray-200 rounded text-xs">✏️</button>
                        <button onClick={(e) => { e.stopPropagation(); onDelete?.(event.id); }} className="p-1 hover:bg-red-100 rounded text-xs">🗑️</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // View: Calendário mensal
  if (viewMode === 'month') {
    const weekDayLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b">
          <button
            type="button"
            onClick={() => setMonthStart((m) => addMonths(m, -1))}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm"
          >
            ← Anterior
          </button>
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-800 text-sm capitalize">
              {monthStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </span>
            <div className="flex items-center gap-1">
              <input
                type="month"
                value={jumpMonth}
                onChange={(e) => setJumpMonth(e.target.value)}
                className="px-2 py-1 text-xs border border-gray-300 rounded bg-white text-gray-700"
                aria-label="Ir para mês e ano"
                title="Ir direto para mês/ano"
              />
              <button
                type="button"
                onClick={jumpToSelectedMonth}
                className="px-2 py-1 text-xs rounded bg-gray-700 text-white hover:bg-gray-800"
                title="Ir para o mês selecionado"
              >
                Ir
              </button>
            </div>
            <div className="flex bg-gray-200 rounded p-0.5">
              <button onClick={() => setViewMode('week')} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Semana</button>
              <button className="px-2 py-1 text-xs rounded bg-white text-gray-800 shadow-sm">Mês</button>
              <button onClick={() => setViewMode('list')} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Lista</button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMonthStart((m) => addMonths(m, 1))}
            className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm"
          >
            Próxima →
          </button>
        </div>
        <div className={`w-full overflow-auto ${compact ? 'max-h-[65vh]' : 'max-h-[75vh]'}`}>
          <div className="grid border-b min-w-0" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
            {weekDayLabels.map((label) => (
              <div key={label} className="p-1.5 text-center text-xs font-medium text-gray-500 border-r last:border-r-0 bg-gray-50">
                {label}
              </div>
            ))}
            {monthGridDays.map((d) => {
              const isCurrentMonth = d.getMonth() === monthStart.getMonth();
              const dayEvents = getEventsForDay(d);
              return (
                <div
                  key={d.toDateString()}
                  className={`min-h-[160px] p-1.5 border-r border-b last:border-r-0 flex flex-col ${!isCurrentMonth ? 'bg-gray-50' : ''} ${isToday(d) ? 'bg-orange-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-1 shrink-0 mb-1">
                    <span
                      className={`text-sm font-medium ${!isCurrentMonth ? 'text-gray-400' : isToday(d) ? 'text-orange-600' : 'text-gray-700'}`}
                    >
                      {d.getDate()}
                    </span>
                    {isCurrentMonth && onAdd && !portalMode && (
                      <button
                        type="button"
                        className="text-[10px] text-orange-600 hover:text-orange-700 hover:underline shrink-0"
                        onClick={() => onAdd(d)}
                      >
                        + Novo
                      </button>
                    )}
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-1">
                    {dayEvents.map((event) => (
                      <CalendarEventCard
                        key={event.id}
                        event={event}
                        density="month"
                        portalMode={portalMode}
                        draggable={!!onEventDrop && !portalMode}
                        getEventStudentNames={getEventStudentNames}
                        onFrequencia={onFrequencia}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        statusLabels={statusLabels}
                        statusColors={statusColors}
                        onCardClick={handleEventCardClick}
                        onPortalStudentsClick={handlePortalStudentsClick}
                        onDragStart={
                          onEventDrop && !portalMode
                            ? (e) => {
                                e.dataTransfer.setData('text/plain', event.id);
                                e.dataTransfer.effectAllowed = 'move';
                                isDraggingRef.current = true;
                              }
                            : undefined
                        }
                        onDragEnd={onEventDrop && !portalMode ? () => { isDraggingRef.current = false; } : undefined}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // View: Calendário semanal compacto
  return (
    <div className="w-full bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      {/* Header compacto */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b">
        <button onClick={onPrev} className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm">
          ← Anterior
        </button>
        <div className="flex items-center gap-3">
          <span className="font-medium text-gray-800 text-sm">
            {days[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} - {days[6].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
          <div className="flex items-center gap-1">
            <input
              type="month"
              value={jumpMonth}
              onChange={(e) => setJumpMonth(e.target.value)}
              className="px-2 py-1 text-xs border border-gray-300 rounded bg-white text-gray-700"
              aria-label="Ir para mês e ano"
              title="Ir direto para mês/ano"
            />
            <button
              type="button"
              onClick={jumpToSelectedMonth}
              className="px-2 py-1 text-xs rounded bg-gray-700 text-white hover:bg-gray-800"
              title="Ir para o mês selecionado"
            >
              Ir
            </button>
          </div>
          <div className="flex bg-gray-200 rounded p-0.5">
            <button className="px-2 py-1 text-xs rounded bg-white text-gray-800 shadow-sm">Semana</button>
            <button onClick={() => { setViewMode('month'); setMonthStart(startOfMonth(base)); }} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Mês</button>
            <button onClick={() => setViewMode('list')} className="px-2 py-1 text-xs rounded text-gray-600 hover:bg-white">Lista</button>
          </div>
        </div>
        <button onClick={onNext} className="p-1.5 hover:bg-gray-200 rounded text-gray-600 text-sm">
          Próxima →
        </button>
      </div>

      {/* Calendar Grid - responsivo: ocupa largura da tela para manter "+ Novo" visível */}
      <div className={`w-full overflow-auto ${compact ? "min-h-[400px] max-h-[70vh]" : "min-h-[500px] max-h-[80vh]"}`}>
        <div className="w-full" style={{ minWidth: 0 }}>
          {/* Days header */}
          <div className="grid sticky top-0 z-10 bg-white border-b" style={{ gridTemplateColumns: '50px repeat(7, minmax(0, 1fr))' }}>
            <div className="p-2 bg-gray-50 border-r text-xs text-gray-500 font-medium">Hora</div>
            {days.map(d => (
              <div 
                key={d.toDateString()} 
                className={`min-w-0 text-center p-2 border-r last:border-r-0 ${isToday(d) ? 'bg-orange-50' : 'bg-gray-50'}`}
              >
                <div className="text-xs text-gray-500">{d.toLocaleDateString('pt-BR', { weekday: 'short' })}</div>
                <div className={`text-lg font-bold ${isToday(d) ? 'text-orange-600' : 'text-gray-700'}`}>{d.getDate()}</div>
                {!portalMode && (
                  <button 
                    className="text-xs text-orange-600 hover:text-orange-700 hover:underline"
                    onClick={() => onAdd(d)}
                  >
                    + Novo
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Time grid */}
          {hours.map((h, hourIndex) => {
            const rowHour = parseInt(h.split(':')[0]);
            const isFirstRow = hourIndex === 0;
            const isLastRow = hourIndex === hours.length - 1;
            return (
            <div key={h} className="grid border-b last:border-b-0" style={{ gridTemplateColumns: '50px repeat(7, minmax(0, 1fr))' }}>
              <div className="p-1 text-xs text-gray-400 border-r bg-gray-50 text-center">{h}</div>
              {days.map(d => {
                const dayEvents = getEventsForDay(d);
                const hourEvents = dayEvents.filter(e => {
                  const eventHour = new Date(e.start).getHours();
                  if (eventHour === rowHour) return true;
                  if (eventHour < startHour && isFirstRow) return true;
                  if (eventHour > endHour && isLastRow) return true;
                  return false;
                });

                return (
                  <div 
                    key={`${d.toDateString()}-${h}`} 
                    className={`${portalMode ? 'min-h-[88px]' : 'min-h-[72px]'} min-w-0 overflow-hidden flex flex-col gap-1 p-1 border-r last:border-r-0 ${isToday(d) ? 'bg-orange-50/30' : 'hover:bg-gray-50'}`}
                    onDragOver={onEventDrop ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } : undefined}
                    onDrop={onEventDrop ? (e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData('text/plain');
                      if (id) onEventDrop(id, new Date(d));
                    } : undefined}
                  >
                    <div className="flex flex-col gap-1 min-w-0 overflow-hidden">
                    {hourEvents.map((event) => (
                      <CalendarEventCard
                        key={event.id}
                        event={event}
                        density="week"
                        portalMode={portalMode}
                        draggable={!!onEventDrop && !portalMode}
                        getEventStudentNames={getEventStudentNames}
                        onFrequencia={onFrequencia}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        statusLabels={statusLabels}
                        statusColors={statusColors}
                        onCardClick={handleEventCardClick}
                        onPortalStudentsClick={handlePortalStudentsClick}
                        onDragStart={
                          onEventDrop && !portalMode
                            ? (e) => {
                                e.dataTransfer.setData('text/plain', event.id);
                                e.dataTransfer.effectAllowed = 'move';
                                isDraggingRef.current = true;
                              }
                            : undefined
                        }
                        onDragEnd={onEventDrop && !portalMode ? () => { isDraggingRef.current = false; } : undefined}
                      />
                    ))}
                    </div>
                  </div>
                );
              })}
            </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
