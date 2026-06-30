// =============================================
// PÁGINA: CONFIGURAÇÕES DA ESCOLA
// =============================================

import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BuildingOfficeIcon,
  PhotoIcon,
  CheckIcon,
  CalendarDaysIcon,
  PlusIcon,
  TrashIcon,
  AcademicCapIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import { supabase } from '../../../lib/supabase';
import type {
  SchoolSettings,
  EventTypeConfig,
  AgendaStatusConfig,
  ContactChannelConfig,
  WhatsAppTemplate,
  EnrollmentProgramTypeConfig,
} from '../types';
import { DEFAULT_ENROLLMENT_ATTENDANCE_TYPES, DEFAULT_ENROLLMENT_PROGRAM_TYPES } from '../types';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../../../lib/whatsappUtils';
import { STUDENT_MENU_ITEMS } from '../../../student/StudentLayout';
import { AccentButton } from '../../../components/AccentButton';
import { logGestaoAuditoria } from '../../../lib/storage';
import { useMenuPrimaryColor } from '../../../hooks/useMenuPrimaryColor';
import { hexToRgba } from '../../../lib/menuColor';

const DEFAULT_EVENT_TYPES: EventTypeConfig[] = [
  { value: 'presencial', label: 'Presencial', hasLink: false, hasRoom: true },
  { value: 'online', label: 'Online', hasLink: true, hasRoom: false },
  { value: 'hibrido', label: 'Híbrido', hasLink: true, hasRoom: true },
];
const DEFAULT_AGENDA_EVENT_STATUSES: AgendaStatusConfig[] = [
  { value: 'pendente', label: 'Não definido', color: '#94a3b8' },
  { value: 'agendado', label: 'Agendada', color: '#f59e0b' },
  { value: 'concluido', label: 'Aula dada', color: '#16a34a' },
  { value: 'cancelado', label: 'Cancelada', color: '#ef4444' },
];

function normalizeToken(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function dedupeEnrollmentTypeConfig(
  list: EnrollmentProgramTypeConfig[] | undefined | null
): EnrollmentProgramTypeConfig[] {
  const current = Array.isArray(list) ? list : [];
  const out: EnrollmentProgramTypeConfig[] = [];
  const seen = new Set<string>();
  for (const item of current) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

const DEFAULT_SETTINGS: SchoolSettings = {
  id: '',
  name: 'Instituto Sol',
  cnpj: '',
  address: '',
  city: '',
  state: '',
  phone: '',
  email: '',
  logo_url: '',
  director_name: '',
  coordinator_name: '',
  agenda_start_hour: 7,
  agenda_end_hour: 22,
  event_types: DEFAULT_EVENT_TYPES,
  agenda_event_statuses: DEFAULT_AGENDA_EVENT_STATUSES,
  period_label: 'Semestre',
  period_count: 2,
  login_banner_image_url: '',
  login_banner_link: '',
  login_subtitle: '',
  login_primary_color: '',
  login_button_color: '',
  portal_aluno_primary_color: '',
  director_signature_url: '',
  coordinator_signature_url: '',
  school_stamp_url: '',
  carteirinha_validity_months: 12,
  // Critérios de aprovação
  min_average_approval: 7.0,
  min_frequency_approval: 75.0,
  recovery_min_average: 4.0,
  recovery_max_average: 6.9,
  // Opções de turmas
  turma_shifts: [
    { value: 'manha', label: 'Manhã' },
    { value: 'tarde', label: 'Tarde' },
    { value: 'noite', label: 'Noite' },
  ],
  turma_statuses: [
    { value: 'ativa', label: 'Ativa' },
    { value: 'inativa', label: 'Inativa' },
    { value: 'concluida', label: 'Concluída' },
  ],
  enrollment_program_types: [...DEFAULT_ENROLLMENT_PROGRAM_TYPES],
  enrollment_attendance_types: [...DEFAULT_ENROLLMENT_ATTENDANCE_TYPES],
  contact_channels: [],
  whatsapp_templates: [...DEFAULT_WHATSAPP_TEMPLATES],
};

export default function ConfigEscolaPage() {
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const menuColor = useMenuPrimaryColor();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const directorSigInputRef = useRef<HTMLInputElement>(null);
  const coordinatorSigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from('school_settings')
        .select('*')
        .maybeSingle();

      if (error) {
        setLoadError('Tabela de configurações pode não existir no banco. Use o formulário abaixo e salve para criar.');
        setSettings({ ...DEFAULT_SETTINGS });
        return;
      }
      if (data) {
        const merged = { ...DEFAULT_SETTINGS, ...data } as SchoolSettings;
        if (typeof (data as { event_types?: unknown }).event_types === 'string') {
          try {
            const arr = JSON.parse((data as { event_types: string }).event_types);
            merged.event_types = Array.isArray(arr) ? arr : DEFAULT_EVENT_TYPES;
          } catch {
            merged.event_types = DEFAULT_EVENT_TYPES;
          }
        } else if (!Array.isArray(merged.event_types)) {
          merged.event_types = DEFAULT_EVENT_TYPES;
        }
        // Parse agenda_event_statuses
        if (typeof (data as { agenda_event_statuses?: unknown }).agenda_event_statuses === 'string') {
          try {
            const arr = JSON.parse((data as { agenda_event_statuses: string }).agenda_event_statuses);
            merged.agenda_event_statuses = Array.isArray(arr) ? arr : DEFAULT_SETTINGS.agenda_event_statuses;
          } catch {
            merged.agenda_event_statuses = DEFAULT_SETTINGS.agenda_event_statuses;
          }
        } else if (!Array.isArray(merged.agenda_event_statuses)) {
          merged.agenda_event_statuses = DEFAULT_SETTINGS.agenda_event_statuses;
        }
        merged.agenda_event_statuses = [
          ...(merged.agenda_event_statuses || []).map((s) => ({
            value: normalizeToken(s.value),
            label: String(s.label || '').trim() || s.value,
            color: /^#[0-9A-Fa-f]{6}$/.test(String(s.color || '').trim()) ? String(s.color).trim() : '#64748b',
          })),
        ];
        for (const base of DEFAULT_AGENDA_EVENT_STATUSES) {
          if (!merged.agenda_event_statuses.some((s) => s.value === base.value)) merged.agenda_event_statuses.push(base);
        }
        // Parse turma_shifts
        if (typeof (data as { turma_shifts?: unknown }).turma_shifts === 'string') {
          try {
            const arr = JSON.parse((data as { turma_shifts: string }).turma_shifts);
            merged.turma_shifts = Array.isArray(arr) ? arr : DEFAULT_SETTINGS.turma_shifts;
          } catch {
            merged.turma_shifts = DEFAULT_SETTINGS.turma_shifts;
          }
        } else if (!Array.isArray(merged.turma_shifts)) {
          merged.turma_shifts = DEFAULT_SETTINGS.turma_shifts;
        }
        // Parse turma_statuses
        if (typeof (data as { turma_statuses?: unknown }).turma_statuses === 'string') {
          try {
            const arr = JSON.parse((data as { turma_statuses: string }).turma_statuses);
            merged.turma_statuses = Array.isArray(arr) ? arr : DEFAULT_SETTINGS.turma_statuses;
          } catch {
            merged.turma_statuses = DEFAULT_SETTINGS.turma_statuses;
          }
        } else if (!Array.isArray(merged.turma_statuses)) {
          merged.turma_statuses = DEFAULT_SETTINGS.turma_statuses;
        }
        // Modalidades de matrícula (nome + cor + id técnico)
        const rawProg = (data as { enrollment_program_types?: unknown }).enrollment_program_types;
        if (typeof rawProg === 'string') {
          try {
            const arr = JSON.parse(rawProg);
            merged.enrollment_program_types = dedupeEnrollmentTypeConfig(
              Array.isArray(arr) && arr.length > 0 ? (arr as EnrollmentProgramTypeConfig[]) : DEFAULT_SETTINGS.enrollment_program_types
            );
          } catch {
            merged.enrollment_program_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_program_types);
          }
        } else if (Array.isArray(rawProg) && rawProg.length > 0) {
          merged.enrollment_program_types = dedupeEnrollmentTypeConfig(rawProg as EnrollmentProgramTypeConfig[]);
        } else if (!Array.isArray(merged.enrollment_program_types) || merged.enrollment_program_types.length === 0) {
          merged.enrollment_program_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_program_types);
        }
        // Formato de realização da matrícula (Presencial/Online/Híbrido)
        const rawAttendance = (data as { enrollment_attendance_types?: unknown }).enrollment_attendance_types;
        if (typeof rawAttendance === 'string') {
          try {
            const arr = JSON.parse(rawAttendance);
            merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(
              Array.isArray(arr) && arr.length > 0 ? (arr as EnrollmentProgramTypeConfig[]) : DEFAULT_SETTINGS.enrollment_attendance_types
            );
          } catch {
            merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_attendance_types);
          }
        } else if (Array.isArray(rawAttendance) && rawAttendance.length > 0) {
          merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(rawAttendance as EnrollmentProgramTypeConfig[]);
        } else if (!Array.isArray(merged.enrollment_attendance_types) || merged.enrollment_attendance_types.length === 0) {
          merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_attendance_types);
        }
        // Parse contact_channels (JSON em texto)
        if (typeof (data as { contact_channels?: unknown }).contact_channels === 'string') {
          try {
            const arr = JSON.parse((data as { contact_channels: string }).contact_channels);
            merged.contact_channels = Array.isArray(arr) ? arr : [];
          } catch {
            merged.contact_channels = [];
          }
        } else if (!Array.isArray(merged.contact_channels)) {
          merged.contact_channels = [];
        }
        // Parse whatsapp_templates (JSON em texto)
        if (typeof (data as { whatsapp_templates?: unknown }).whatsapp_templates === 'string') {
          try {
            const arr = JSON.parse((data as { whatsapp_templates: string }).whatsapp_templates);
            merged.whatsapp_templates = Array.isArray(arr) && arr.length > 0 ? arr : [...DEFAULT_WHATSAPP_TEMPLATES];
          } catch {
            merged.whatsapp_templates = [...DEFAULT_WHATSAPP_TEMPLATES];
          }
        } else if (!Array.isArray(merged.whatsapp_templates) || merged.whatsapp_templates.length === 0) {
          merged.whatsapp_templates = [...DEFAULT_WHATSAPP_TEMPLATES];
        }
        const rawMenu = (data as { portal_aluno_menu_enabled?: unknown }).portal_aluno_menu_enabled;
        if (Array.isArray(rawMenu)) {
          merged.portal_aluno_menu_enabled = rawMenu.length > 0 ? rawMenu : undefined;
        } else if (typeof rawMenu === 'string') {
          try {
            const arr = JSON.parse(rawMenu);
            merged.portal_aluno_menu_enabled = Array.isArray(arr) && arr.length > 0 ? arr : undefined;
          } catch {
            merged.portal_aluno_menu_enabled = undefined;
          }
        } else {
          merged.portal_aluno_menu_enabled = undefined;
        }
        if (merged.period_label == null) merged.period_label = 'Semestre';
        if (merged.period_count == null) merged.period_count = 2;
        setSettings(merged);
        try {
          const hexPortal = merged.portal_aluno_primary_color?.trim();
          if (hexPortal && /^#[0-9A-Fa-f]{6}$/.test(hexPortal)) {
            localStorage.setItem('school_portal_aluno_primary_color', hexPortal);
          }
          const hexMenu = merged.login_primary_color?.trim();
          if (hexMenu && /^#[0-9A-Fa-f]{6}$/.test(hexMenu)) {
            localStorage.setItem('school_login_primary_color', hexMenu);
          }
        } catch { /* ignore */ }
      } else {
        setSettings({ ...DEFAULT_SETTINGS });
      }
    } catch {
      setLoadError('Erro ao carregar. Verifique a conexão.');
      setSettings({ ...DEFAULT_SETTINGS });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!settings) return;

    setSaving(true);
    setLoadError(null);
    try {
      const eventTypesPayload = Array.isArray(settings.event_types)
        ? JSON.stringify(settings.event_types)
        : null;
      const normalizedAgendaStatuses = Array.isArray(settings.agenda_event_statuses)
        ? settings.agenda_event_statuses
            .map((s) => ({
              value: normalizeToken(s.value),
              label: String(s.label || '').trim(),
              color: /^#[0-9A-Fa-f]{6}$/.test(String(s.color || '').trim()) ? String(s.color).trim() : '#64748b',
            }))
            .filter((s) => s.value && s.label)
        : [];
      for (const base of DEFAULT_AGENDA_EVENT_STATUSES) {
        if (!normalizedAgendaStatuses.some((s) => s.value === base.value)) normalizedAgendaStatuses.push(base);
      }
      const agendaEventStatusesPayload = JSON.stringify(normalizedAgendaStatuses);
      const turmaShiftsPayload = Array.isArray(settings.turma_shifts)
        ? JSON.stringify(settings.turma_shifts)
        : null;
      const turmaStatusesPayload = Array.isArray(settings.turma_statuses)
        ? JSON.stringify(settings.turma_statuses)
        : null;
      const enrollmentProgramTypesPayload = Array.isArray(settings.enrollment_program_types) && settings.enrollment_program_types.length > 0
        ? JSON.stringify(settings.enrollment_program_types)
        : null;
      const enrollmentAttendanceTypesPayload = Array.isArray(settings.enrollment_attendance_types) && settings.enrollment_attendance_types.length > 0
        ? JSON.stringify(settings.enrollment_attendance_types)
        : null;
      const portalMenuPayload = Array.isArray(settings.portal_aluno_menu_enabled) && settings.portal_aluno_menu_enabled.length > 0
        ? JSON.stringify(settings.portal_aluno_menu_enabled)
        : null;
      if (settings.id) {
        const payload = {
          ...settings,
          event_types: eventTypesPayload,
          agenda_event_statuses: agendaEventStatusesPayload,
          turma_shifts: turmaShiftsPayload,
          turma_statuses: turmaStatusesPayload,
          enrollment_program_types: enrollmentProgramTypesPayload,
          enrollment_attendance_types: enrollmentAttendanceTypesPayload,
          period_label: settings.period_label ?? 'Semestre',
          period_count: settings.period_count ?? 2,
          contact_channels: Array.isArray(settings.contact_channels)
            ? JSON.stringify(settings.contact_channels)
            : null,
          whatsapp_templates: Array.isArray(settings.whatsapp_templates) && settings.whatsapp_templates.length > 0
            ? JSON.stringify(settings.whatsapp_templates)
            : null,
          portal_aluno_menu_enabled: portalMenuPayload,
        };
        const { error } = await supabase
          .from('school_settings')
          .update(payload)
          .eq('id', settings.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from('school_settings')
          .insert({
            name: settings.name?.trim() || null,
            cnpj: settings.cnpj || null,
            address: settings.address || null,
            city: settings.city || null,
            state: settings.state || null,
            phone: settings.phone || null,
            email: settings.email || null,
            logo_url: settings.logo_url || null,
            director_name: settings.director_name || null,
            coordinator_name: settings.coordinator_name || null,
            agenda_start_hour: settings.agenda_start_hour ?? 7,
            agenda_end_hour: settings.agenda_end_hour ?? 22,
            event_types: eventTypesPayload,
            agenda_event_statuses: agendaEventStatusesPayload,
            period_label: settings.period_label ?? 'Semestre',
            period_count: settings.period_count ?? 2,
            login_banner_image_url: settings.login_banner_image_url || null,
            login_banner_link: settings.login_banner_link || null,
            login_subtitle: settings.login_subtitle || null,
            login_primary_color: (settings.login_primary_color || '').trim() || null,
            login_button_color: (settings.login_button_color || '').trim() || null,
            portal_aluno_primary_color: (settings.portal_aluno_primary_color || '').trim() || null,
            director_signature_url: settings.director_signature_url || null,
            coordinator_signature_url: settings.coordinator_signature_url || null,
            school_stamp_url: settings.school_stamp_url || null,
            carteirinha_validity_months: settings.carteirinha_validity_months ?? 12,
            min_average_approval: settings.min_average_approval ?? 7.0,
            min_frequency_approval: settings.min_frequency_approval ?? 75.0,
            recovery_min_average: settings.recovery_min_average ?? 4.0,
            recovery_max_average: settings.recovery_max_average ?? 6.9,
            turma_shifts: turmaShiftsPayload,
            turma_statuses: turmaStatusesPayload,
            enrollment_program_types: enrollmentProgramTypesPayload,
            enrollment_attendance_types: enrollmentAttendanceTypesPayload,
            contact_channels: Array.isArray(settings.contact_channels)
              ? JSON.stringify(settings.contact_channels)
              : null,
            whatsapp_templates: Array.isArray(settings.whatsapp_templates) && settings.whatsapp_templates.length > 0
              ? JSON.stringify(settings.whatsapp_templates)
              : null,
            portal_aluno_menu_enabled: portalMenuPayload,
          })
          .select()
          .single();
        if (error) throw error;
        if (inserted) {
          const merged = { ...DEFAULT_SETTINGS, ...inserted } as SchoolSettings;
          if (typeof (inserted as { event_types?: unknown }).event_types === 'string') {
            try {
              const arr = JSON.parse((inserted as { event_types: string }).event_types);
              merged.event_types = Array.isArray(arr) ? arr : DEFAULT_EVENT_TYPES;
            } catch {
              merged.event_types = DEFAULT_EVENT_TYPES;
            }
          }
          if (typeof (inserted as { agenda_event_statuses?: unknown }).agenda_event_statuses === 'string') {
            try {
              const arr = JSON.parse((inserted as { agenda_event_statuses: string }).agenda_event_statuses);
              merged.agenda_event_statuses = Array.isArray(arr) ? arr : DEFAULT_AGENDA_EVENT_STATUSES;
            } catch {
              merged.agenda_event_statuses = DEFAULT_AGENDA_EVENT_STATUSES;
            }
          }
          if (typeof (inserted as { contact_channels?: unknown }).contact_channels === 'string') {
            try {
              const arr = JSON.parse((inserted as { contact_channels: string }).contact_channels);
              merged.contact_channels = Array.isArray(arr) ? arr : [];
            } catch {
              merged.contact_channels = [];
            }
          }
          if (typeof (inserted as { whatsapp_templates?: unknown }).whatsapp_templates === 'string') {
            try {
              const arr = JSON.parse((inserted as { whatsapp_templates: string }).whatsapp_templates);
              merged.whatsapp_templates = Array.isArray(arr) && arr.length > 0 ? arr : [...DEFAULT_WHATSAPP_TEMPLATES];
            } catch {
              merged.whatsapp_templates = [...DEFAULT_WHATSAPP_TEMPLATES];
            }
          }
          const rawProgIns = (inserted as { enrollment_program_types?: unknown }).enrollment_program_types;
          if (typeof rawProgIns === 'string') {
            try {
              const arr = JSON.parse(rawProgIns);
              merged.enrollment_program_types = dedupeEnrollmentTypeConfig(
                Array.isArray(arr) && arr.length > 0 ? (arr as EnrollmentProgramTypeConfig[]) : DEFAULT_SETTINGS.enrollment_program_types
              );
            } catch {
              merged.enrollment_program_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_program_types);
            }
          } else if (Array.isArray(rawProgIns) && rawProgIns.length > 0) {
            merged.enrollment_program_types = dedupeEnrollmentTypeConfig(rawProgIns as EnrollmentProgramTypeConfig[]);
          }
          const rawAttendanceIns = (inserted as { enrollment_attendance_types?: unknown }).enrollment_attendance_types;
          if (typeof rawAttendanceIns === 'string') {
            try {
              const arr = JSON.parse(rawAttendanceIns);
              merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(
                Array.isArray(arr) && arr.length > 0 ? (arr as EnrollmentProgramTypeConfig[]) : DEFAULT_SETTINGS.enrollment_attendance_types
              );
            } catch {
              merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(DEFAULT_SETTINGS.enrollment_attendance_types);
            }
          } else if (Array.isArray(rawAttendanceIns) && rawAttendanceIns.length > 0) {
            merged.enrollment_attendance_types = dedupeEnrollmentTypeConfig(rawAttendanceIns as EnrollmentProgramTypeConfig[]);
          }
          setSettings(merged);
        }
      }
      setSaved(true);
      try {
        if (settings.login_primary_color && /^#[0-9A-Fa-f]{6}$/i.test(settings.login_primary_color.trim())) {
          localStorage.setItem('school_login_primary_color', settings.login_primary_color.trim());
        } else {
          localStorage.removeItem('school_login_primary_color');
        }
        if (settings.login_button_color && /^#[0-9A-Fa-f]{6}$/i.test(settings.login_button_color.trim())) {
          localStorage.setItem('school_login_button_color', settings.login_button_color.trim());
        } else {
          localStorage.removeItem('school_login_button_color');
        }
        if (settings.portal_aluno_primary_color && /^#[0-9A-Fa-f]{6}$/i.test(settings.portal_aluno_primary_color.trim())) {
          localStorage.setItem('school_portal_aluno_primary_color', settings.portal_aluno_primary_color.trim());
        } else {
          localStorage.removeItem('school_portal_aluno_primary_color');
        }
      } catch (_) { /* ignore */ }
      window.dispatchEvent(new Event('schoolSettingsSaved'));
      logGestaoAuditoria(
        'Edição',
        'Configurações da escola',
        `Salvou configurações gerais${settings.name?.trim() ? ` · "${settings.name.trim()}"` : ''}`
      );
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      const msg = err && typeof (err as { message?: string }).message === 'string' ? (err as { message: string }).message : 'Erro ao salvar.';
      setLoadError(msg + ' Confira se a tabela school_settings existe no Supabase.');
    } finally {
      setSaving(false);
    }
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setSettings({ ...settings, logo_url: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  }

  function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSettings({ ...settings, login_banner_image_url: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  }

  function handleDirectorSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSettings({ ...settings, director_signature_url: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  }

  function handleCoordinatorSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSettings({ ...settings, coordinator_signature_url: event.target?.result as string });
    };
    reader.readAsDataURL(file);
  }

  function handleStampUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !settings) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSettings({ ...settings, school_stamp_url: event.target?.result as string });
    };
    reader.readAsDataURL(file);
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
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <BuildingOfficeIcon className="w-8 h-8 text-orange-500" />
            Configurações da Escola
          </h1>
          <p className="text-gray-600 mt-2">
            Dados que aparecerão nos documentos gerados (incluindo o logo usado em todos os documentos).
          </p>
          <Link
            to="/gestao/documentos/declaracao-matricula-pos"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-lg text-sm hover:bg-indigo-100"
          >
            <AcademicCapIcon className="w-5 h-5" />
            Declaração de Matrícula - Pós (instituições e textos)
          </Link>
        </div>

        {loadError && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
            {loadError}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
          {/* Logo (tela de login e documentos: carteirinha, boletim, histórico, declaração, atestado, contrato) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Logo da Escola
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Este logo será exibido em todos os documentos gerados que possuem logo (carteirinha, boletim, histórico, declaração, atestado, contrato).
            </p>
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                {settings.logo_url ? (
                  <img src={settings.logo_url} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <PhotoIcon className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <input ref={logoInputRef} type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              <AccentButton onClick={() => logoInputRef.current?.click()} className="py-2 px-4">
                Escolher arquivo
              </AccentButton>
            </div>
          </div>

          {/* Validade da carteirinha de estudante */}
          <div className="pt-4 border-t border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Validade da carteirinha de estudante
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Período de validade em meses a partir da data de emissão. Ex.: 12 = 1 ano. Esta data aparece como &quot;Válida até&quot; na carteirinha.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={60}
                value={settings.carteirinha_validity_months ?? 12}
                onChange={(e) => setSettings({ ...settings, carteirinha_validity_months: parseInt(e.target.value, 10) || 12 })}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
              <span className="text-sm text-gray-600">meses</span>
            </div>
          </div>

          {/* Critérios de Aprovação */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Critérios de Aprovação</h2>
            <p className="text-sm text-gray-500 mb-4">
              Defina os critérios de aprovação e recuperação que serão aplicados nos documentos (boletins, históricos) e no portal do aluno.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Média mínima para aprovação
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Nota mínima para ser considerado aprovado (ex.: 7.0)
                </p>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={settings.min_average_approval ?? 7.0}
                  onChange={(e) => setSettings({ ...settings, min_average_approval: parseFloat(e.target.value) || 7.0 })}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Frequência mínima para aprovação (%)
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Percentual mínimo de presença (ex.: 75%)
                </p>
                <input
                  type="number"
                  step="1"
                  min={0}
                  max={100}
                  value={settings.min_frequency_approval ?? 75}
                  onChange={(e) => setSettings({ ...settings, min_frequency_approval: parseInt(e.target.value, 10) || 75 })}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Média mínima para recuperação
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Nota mínima para ter direito à prova de recuperação (ex.: 4.0)
                </p>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={settings.recovery_min_average ?? 4.0}
                  onChange={(e) => setSettings({ ...settings, recovery_min_average: parseFloat(e.target.value) || 4.0 })}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Média máxima para recuperação
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Nota máxima para ter direito à prova de recuperação (ex.: 6.9)
                </p>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={10}
                  value={settings.recovery_max_average ?? 6.9}
                  onChange={(e) => setSettings({ ...settings, recovery_max_average: parseFloat(e.target.value) || 6.9 })}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
            </div>
          </div>

          {/* Opções de Turmas */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Opções de Turmas</h2>
            <p className="text-sm text-gray-500 mb-4">
              Configure os turnos e status disponíveis ao criar ou editar turmas.
            </p>

            {/* Turnos */}
            <div className="mb-6">
              <h3 className="text-md font-medium text-gray-700 mb-2">Turnos</h3>
              <div className="space-y-2">
                {(settings.turma_shifts ?? []).map((shift, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Valor (ex.: manha)"
                      value={shift.value}
                      onChange={(e) => {
                        const arr = [...(settings.turma_shifts ?? [])];
                        arr[idx] = { ...arr[idx], value: e.target.value };
                        setSettings({ ...settings, turma_shifts: arr });
                      }}
                      className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Rótulo (ex.: Manhã)"
                      value={shift.label}
                      onChange={(e) => {
                        const arr = [...(settings.turma_shifts ?? [])];
                        arr[idx] = { ...arr[idx], label: e.target.value };
                        setSettings({ ...settings, turma_shifts: arr });
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const arr = (settings.turma_shifts ?? []).filter((_, i) => i !== idx);
                        setSettings({ ...settings, turma_shifts: arr });
                      }}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                <AccentButton
                  variant="link"
                  onClick={() => {
                    const arr = [...(settings.turma_shifts ?? []), { value: '', label: '' }];
                    setSettings({ ...settings, turma_shifts: arr });
                  }}
                  className="flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" /> Adicionar turno
                </AccentButton>
              </div>
            </div>

            {/* Status */}
            <div>
              <h3 className="text-md font-medium text-gray-700 mb-2">Status</h3>
              <div className="space-y-2">
                {(settings.turma_statuses ?? []).map((status, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Valor (ex.: ativa)"
                      value={status.value}
                      onChange={(e) => {
                        const arr = [...(settings.turma_statuses ?? [])];
                        arr[idx] = { ...arr[idx], value: e.target.value };
                        setSettings({ ...settings, turma_statuses: arr });
                      }}
                      className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Rótulo (ex.: Ativa)"
                      value={status.label}
                      onChange={(e) => {
                        const arr = [...(settings.turma_statuses ?? [])];
                        arr[idx] = { ...arr[idx], label: e.target.value };
                        setSettings({ ...settings, turma_statuses: arr });
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const arr = (settings.turma_statuses ?? []).filter((_, i) => i !== idx);
                        setSettings({ ...settings, turma_statuses: arr });
                      }}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                <AccentButton
                  variant="link"
                  onClick={() => {
                    const arr = [...(settings.turma_statuses ?? []), { value: '', label: '' }];
                    setSettings({ ...settings, turma_statuses: arr });
                  }}
                  className="flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" /> Adicionar status
                </AccentButton>
              </div>
            </div>

            {/* Tipo de curso contratado (Curso livre, Pós...) */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-md font-medium text-gray-700 mb-1">Tipo de curso contratado</h3>
              <p className="text-xs text-gray-500 mb-3">
                Classificação comercial/contratual (ex.: Curso livre, Pós-graduação). O <strong>Identificador</strong> é gravado no banco — evite mudar depois de matricular alunos, ou atualize as matrículas.
              </p>
              <div className="space-y-3">
                {(settings.enrollment_program_types ?? []).map((row, idx) => (
                  <div key={`${row.id}-${idx}`} className="flex flex-wrap items-center gap-2 p-2 rounded-lg border border-gray-100 bg-gray-50/80">
                    <input
                      type="text"
                      title="Identificador técnico (único)"
                      placeholder="id (ex: curso_livre)"
                      value={row.id}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_program_types ?? [])];
                        arr[idx] = { ...arr[idx], id: e.target.value.trim() };
                        setSettings({ ...settings, enrollment_program_types: arr });
                      }}
                      className="w-36 px-2 py-1.5 text-xs font-mono border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <input
                      type="text"
                      placeholder="Nome exibido"
                      value={row.name}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_program_types ?? [])];
                        arr[idx] = { ...arr[idx], name: e.target.value };
                        setSettings({ ...settings, enrollment_program_types: arr });
                      }}
                      className="flex-1 min-w-[120px] px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(row.color) ? row.color : '#64748b'}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_program_types ?? [])];
                        arr[idx] = { ...arr[idx], color: e.target.value };
                        setSettings({ ...settings, enrollment_program_types: arr });
                      }}
                      className="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                      title="Cor do selo"
                    />
                    <input
                      type="text"
                      placeholder="#RRGGBB"
                      value={row.color}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_program_types ?? [])];
                        arr[idx] = { ...arr[idx], color: e.target.value.trim() };
                        setSettings({ ...settings, enrollment_program_types: arr });
                      }}
                      className="w-24 px-2 py-1.5 text-xs font-mono border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const arr = (settings.enrollment_program_types ?? []).filter((_, i) => i !== idx);
                        setSettings({ ...settings, enrollment_program_types: arr.length > 0 ? arr : [...DEFAULT_ENROLLMENT_PROGRAM_TYPES] });
                      }}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                      title="Remover"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                <AccentButton
                  variant="link"
                  onClick={() => {
                    const nid =
                      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                        ? crypto.randomUUID()
                        : `mod_${Date.now()}`;
                    const arr = [
                      ...(settings.enrollment_program_types ?? []),
                      { id: nid, name: 'Nova modalidade', color: '#0d9488' },
                    ];
                    setSettings({ ...settings, enrollment_program_types: arr });
                  }}
                  className="flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" /> Adicionar modalidade
                </AccentButton>
              </div>
            </div>

            {/* Formato de realização do curso (Presencial/Online/Híbrido) */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-md font-medium text-gray-700 mb-1">Formato de realização do curso</h3>
              <p className="text-xs text-gray-500 mb-3">
                Classificação operacional da matrícula (Presencial, Online, Híbrido etc.). Esse selo aparece na listagem de alunos por turma para facilitar a identificação do perfil dos alunos.
              </p>
              <div className="space-y-3">
                {(settings.enrollment_attendance_types ?? []).map((row, idx) => (
                  <div key={`${row.id}-${idx}`} className="flex flex-wrap items-center gap-2 p-2 rounded-lg border border-gray-100 bg-gray-50/80">
                    <input
                      type="text"
                      title="Identificador técnico (único)"
                      placeholder="id (ex: presencial)"
                      value={row.id}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_attendance_types ?? [])];
                        arr[idx] = { ...arr[idx], id: e.target.value.trim() };
                        setSettings({ ...settings, enrollment_attendance_types: arr });
                      }}
                      className="w-36 px-2 py-1.5 text-xs font-mono border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <input
                      type="text"
                      placeholder="Nome exibido"
                      value={row.name}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_attendance_types ?? [])];
                        arr[idx] = { ...arr[idx], name: e.target.value };
                        setSettings({ ...settings, enrollment_attendance_types: arr });
                      }}
                      className="flex-1 min-w-[120px] px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(row.color) ? row.color : '#16a34a'}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_attendance_types ?? [])];
                        arr[idx] = { ...arr[idx], color: e.target.value };
                        setSettings({ ...settings, enrollment_attendance_types: arr });
                      }}
                      className="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                      title="Cor do selo"
                    />
                    <input
                      type="text"
                      placeholder="#RRGGBB"
                      value={row.color}
                      onChange={(e) => {
                        const arr = [...(settings.enrollment_attendance_types ?? [])];
                        arr[idx] = { ...arr[idx], color: e.target.value.trim() };
                        setSettings({ ...settings, enrollment_attendance_types: arr });
                      }}
                      className="w-24 px-2 py-1.5 text-xs font-mono border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const arr = (settings.enrollment_attendance_types ?? []).filter((_, i) => i !== idx);
                        setSettings({ ...settings, enrollment_attendance_types: arr.length > 0 ? arr : [...DEFAULT_ENROLLMENT_ATTENDANCE_TYPES] });
                      }}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                      title="Remover"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                <AccentButton
                  variant="link"
                  onClick={() => {
                    const nid =
                      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                        ? crypto.randomUUID()
                        : `fmt_${Date.now()}`;
                    const arr = [
                      ...(settings.enrollment_attendance_types ?? []),
                      { id: nid, name: 'Novo formato', color: '#0d9488' },
                    ];
                    setSettings({ ...settings, enrollment_attendance_types: arr });
                  }}
                  className="flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" /> Adicionar formato
                </AccentButton>
              </div>
            </div>
          </div>

          {/* Portal do Aluno - Seções visíveis */}
          <div className="pt-6 border-t border-gray-200">
            <div className="rounded-xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50 p-6 shadow-inner">
              <div className="flex items-center gap-2 mb-2">
                <AcademicCapIcon className="w-6 h-6 text-indigo-600" />
                <h2 className="text-lg font-semibold text-indigo-900">Portal do Aluno — Seções Visíveis</h2>
              </div>
              <p className="text-sm text-indigo-700/90 mb-4">
                Marque as seções que os alunos poderão acessar no menu. Se desmarcar, nenhum aluno verá ou acessará aquela parte.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STUDENT_MENU_ITEMS.map((item) => {
                  const enabled = settings.portal_aluno_menu_enabled;
                  const isChecked = !enabled || enabled.length === 0 || enabled.includes(item.path);
                  const isInicio = item.path === '/aluno';
                  return (
                    <label
                      key={item.path}
                      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                        isInicio
                          ? 'bg-indigo-100/50 border-indigo-200 cursor-not-allowed opacity-90'
                          : 'bg-white/70 border-indigo-100 hover:bg-white cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isInicio}
                        onChange={(e) => {
                          if (isInicio) return;
                          const current = settings.portal_aluno_menu_enabled;
                          const allPaths = STUDENT_MENU_ITEMS.map((m) => m.path);
                          const effective = current && current.length > 0 ? current : allPaths;
                          if (e.target.checked) {
                            const next = [...effective, item.path].filter((p) => allPaths.includes(p));
                            setSettings({ ...settings, portal_aluno_menu_enabled: next.length === allPaths.length ? [] : next });
                          } else {
                            const next = effective.filter((p) => p !== item.path);
                            setSettings({ ...settings, portal_aluno_menu_enabled: next });
                          }
                        }}
                        className="w-5 h-5 text-indigo-600 border-indigo-300 rounded focus:ring-indigo-500 disabled:opacity-60"
                      />
                      <span className="text-lg">{item.icon}</span>
                      <span className="text-sm font-medium text-gray-800">
                        {item.label}
                        {isInicio && <span className="text-xs text-indigo-600 ml-1">(sempre visível)</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-indigo-600/80 mt-3">
                Todos marcados = todos visíveis. Ao desmarcar, a seção some do menu e o acesso direto é bloqueado.
              </p>
            </div>
          </div>

          {/* Banner da tela de login */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Banner da tela de login</h2>
            <p className="text-sm text-gray-500 mb-4">
              Imagem exibida no painel esquerdo da tela de login (ex.: anúncio de cursos novos ou recados aos alunos). Opcionalmente, defina um link para o banner ser clicável.
            </p>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
              <strong>Tamanho recomendado:</strong> proporção <strong>4:3</strong> (ex.: 800×600 px ou 1200×900 px) para ficar nítido no desktop.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="w-40 h-40 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0 ring-2 ring-white shadow-inner">
                {settings.login_banner_image_url ? (
                  <img src={settings.login_banner_image_url} alt="Banner login" className="w-full h-full object-cover" />
                ) : (
                  <PhotoIcon className="w-10 h-10 text-gray-400" />
                )}
              </div>
              <div className="flex-1 space-y-3 min-w-0">
                <input ref={bannerInputRef} type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                <AccentButton onClick={() => bannerInputRef.current?.click()} className="py-2 px-4">
                  Escolher arquivo
                </AccentButton>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link ao clicar no banner (opcional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={settings.login_banner_link || ''}
                    onChange={(e) => setSettings({ ...settings, login_banner_link: e.target.value.trim() })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                  />
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-1">Texto abaixo do nome na tela de login</label>
              <p className="text-xs text-gray-500 mb-2">Ex.: &quot;Acesse sua conta para acompanhar aulas, materiais e sua jornada de aprendizado.&quot; Deixe vazio para não exibir.</p>
              <input
                type="text"
                placeholder="Opcional"
                value={settings.login_subtitle || ''}
                onChange={(e) => setSettings({ ...settings, login_subtitle: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cor principal (login, menu e início do portal)</label>
                <p className="text-xs text-gray-500 mb-2">Usada no login, na tela &quot;Selecione o módulo&quot; e nos menus de Gestão, Secretaria e Financeiro. Hex, ex.: #ea580c</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.login_primary_color && /^#[0-9A-Fa-f]{6}$/.test(settings.login_primary_color) ? settings.login_primary_color : '#ea580c'}
                    onChange={(e) => setSettings({ ...settings, login_primary_color: e.target.value })}
                    className="w-10 h-10 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    placeholder="#ea580c"
                    value={settings.login_primary_color || ''}
                    onChange={(e) => setSettings({ ...settings, login_primary_color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cor do botão Entrar</label>
                <p className="text-xs text-gray-500 mb-2">Botão de login. Hex, ex.: #d97706</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.login_button_color && /^#[0-9A-Fa-f]{6}$/.test(settings.login_button_color) ? settings.login_button_color : '#d97706'}
                    onChange={(e) => setSettings({ ...settings, login_button_color: e.target.value })}
                    className="w-10 h-10 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    placeholder="#d97706"
                    value={settings.login_button_color || ''}
                    onChange={(e) => setSettings({ ...settings, login_button_color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cor do Portal do Aluno (início)</label>
                <p className="text-xs text-gray-500 mb-2">Tela inicial que o aluno vê ao fazer login. Hex, ex.: #1e3a8a (azul)</p>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.portal_aluno_primary_color && /^#[0-9A-Fa-f]{6}$/.test(settings.portal_aluno_primary_color) ? settings.portal_aluno_primary_color : '#1e3a8a'}
                    onChange={(e) => setSettings({ ...settings, portal_aluno_primary_color: e.target.value })}
                    className="w-10 h-10 rounded border border-gray-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    placeholder="#1e3a8a"
                    value={settings.portal_aluno_primary_color || ''}
                    onChange={(e) => setSettings({ ...settings, portal_aluno_primary_color: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Nome */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nome da Instituição
            </label>
            <p className="text-xs text-gray-500 mb-1">Usado na tela de login e em documentos.</p>
            <input
              type="text"
              value={settings.name || ''}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
            />
          </div>

          {/* CNPJ */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              CNPJ
            </label>
            <input
              type="text"
              value={settings.cnpj || ''}
              onChange={(e) => setSettings({ ...settings, cnpj: e.target.value })}
              placeholder="00.000.000/0000-00"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
            />
          </div>

          {/* Endereço */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Endereço
              </label>
              <input
                type="text"
                value={settings.address || ''}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cidade
              </label>
              <input
                type="text"
                value={settings.city || ''}
                onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estado
              </label>
              <input
                type="text"
                value={settings.state || ''}
                onChange={(e) => setSettings({ ...settings, state: e.target.value })}
                placeholder="SP"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Telefone
              </label>
              <input
                type="text"
                value={settings.phone || ''}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                placeholder="(11) 99999-9999"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email de Contato
            </label>
            <input
              type="email"
              value={settings.email || ''}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
            />
          </div>

          {/* Contato com a escola / Fale Conosco (WhatsApp) */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Contato com a escola · Fale Conosco</h2>
            <p className="text-sm text-gray-500 mb-4">
              Configure os canais de contato que aparecerão no portal do aluno (menu &quot;Fale Conosco&quot;). 
              Cada linha gera um link personalizado de WhatsApp com mensagem pronta.
            </p>
            <div className="space-y-2">
              {(settings.contact_channels ?? []).map((ch: ContactChannelConfig, idx) => (
                <div key={ch.id ?? idx} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Tipo</label>
                    <input
                      type="text"
                      placeholder="Ex.: Suporte, Secretaria, Financeiro"
                      value={ch.type}
                      onChange={(e) => {
                        const arr = [...(settings.contact_channels ?? [])];
                        arr[idx] = { ...arr[idx], type: e.target.value };
                        setSettings({ ...settings, contact_channels: arr });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Nº Telefone (WhatsApp)</label>
                    <input
                      type="text"
                      placeholder="(11) 99999-9999"
                      value={ch.phone}
                      onChange={(e) => {
                        const arr = [...(settings.contact_channels ?? [])];
                        arr[idx] = { ...arr[idx], phone: e.target.value };
                        setSettings({ ...settings, contact_channels: arr });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Mensagem padrão</label>
                    <textarea
                      rows={2}
                      placeholder="Ex.: Olá, sou aluno do DRM School e preciso de ajuda com minhas parcelas."
                      value={ch.message}
                      onChange={(e) => {
                        const arr = [...(settings.contact_channels ?? [])];
                        arr[idx] = { ...arr[idx], message: e.target.value };
                        setSettings({ ...settings, contact_channels: arr });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const arr = (settings.contact_channels ?? []).filter((_, i) => i !== idx);
                      setSettings({ ...settings, contact_channels: arr });
                    }}
                    className="md:col-span-3 inline-flex items-center justify-center gap-1 px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded-lg mt-1"
                  >
                    <TrashIcon className="w-4 h-4" /> Remover canal
                  </button>
                </div>
              ))}
              <AccentButton
                variant="link"
                onClick={() => {
                  const arr = [...(settings.contact_channels ?? []), { id: crypto.randomUUID?.() ?? String(Date.now()), type: '', phone: '', message: '' }];
                  setSettings({ ...settings, contact_channels: arr });
                }}
                className="flex items-center gap-1"
              >
                <PlusIcon className="w-4 h-4" /> Adicionar canal de contato
              </AccentButton>
            </div>
          </div>

          {/* Templates de WhatsApp */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <ChatBubbleLeftRightIcon className="w-5 h-5 text-green-600" />
              Templates de WhatsApp
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Mensagens usadas nos botões de contato via WhatsApp (Inadimplência, Alunos, Riscos, Pacientes, etc.). 
              Use placeholders: <code className="bg-gray-100 px-1 rounded">{'{{nome}}'}</code>, <code className="bg-gray-100 px-1 rounded">{'{{valor}}'}</code>, <code className="bg-gray-100 px-1 rounded">{'{{curso}}'}</code>, <code className="bg-gray-100 px-1 rounded">{'{{data}}'}</code>.
            </p>
            <div className="space-y-3">
              {DEFAULT_WHATSAPP_TEMPLATES.map((defaultTpl) => {
                const templates = settings.whatsapp_templates ?? [];
                const tpl = templates.find((t) => t.key === defaultTpl.key) ?? defaultTpl;
                const updateTpl = (updates: Partial<WhatsAppTemplate>) => {
                  const base = templates.length > 0 ? [...templates] : [...DEFAULT_WHATSAPP_TEMPLATES];
                  const idx = base.findIndex((t) => t.key === defaultTpl.key);
                  if (idx >= 0) {
                    base[idx] = { ...base[idx], ...updates };
                  } else {
                    base.push({ ...defaultTpl, ...updates });
                  }
                  setSettings({ ...settings, whatsapp_templates: base });
                };
                return (
                  <div key={tpl.key} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono text-gray-500">{tpl.key}</span>
                    </div>
                    <div className="mb-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">Rótulo</label>
                      <input
                        type="text"
                        placeholder="Ex.: Cobrança inadimplência"
                        value={tpl.label}
                        onChange={(e) => updateTpl({ label: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Mensagem</label>
                      <textarea
                        rows={2}
                        placeholder="Olá {{nome}}, ..."
                        value={tpl.message}
                        onChange={(e) => updateTpl({ message: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 bg-white text-gray-900"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Responsáveis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome do Diretor(a)
              </label>
              <input
                type="text"
                value={settings.director_name || ''}
                onChange={(e) => setSettings({ ...settings, director_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome do Coordenador(a)
              </label>
              <input
                type="text"
                value={settings.coordinator_name || ''}
                onChange={(e) => setSettings({ ...settings, coordinator_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
              />
            </div>
          </div>

          {/* Secretaria Acadêmica - Assinaturas para documentos */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Secretaria Acadêmica</h2>
            <p className="text-sm text-gray-500 mb-4">
              Carimbo e Assinatura — Envie as imagens das assinaturas para que apareçam nos documentos gerados (declarações, atestados, histórico, boletim), evitando assinatura manual.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">Assinatura do(a) Diretor(a)</label>
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="w-40 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0">
                    {settings.director_signature_url ? (
                      <img src={settings.director_signature_url} alt="Assinatura Diretor" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400 text-center px-2">Imagem da assinatura</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 w-full sm:w-auto">
                    <input
                      ref={directorSigInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleDirectorSignatureUpload}
                      className="hidden"
                    />
                    <AccentButton onClick={() => directorSigInputRef.current?.click()}>
                      Escolher arquivo
                    </AccentButton>
                    <p className="text-xs text-gray-500 mt-1 break-words">PNG ou JPG, fundo transparente se possível</p>
                  </div>
                </div>
              </div>
              <div className="min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">Assinatura do(a) Coordenador(a)</label>
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="w-40 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0">
                    {settings.coordinator_signature_url ? (
                      <img src={settings.coordinator_signature_url} alt="Assinatura Coordenador" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400 text-center px-2">Imagem da assinatura</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 w-full sm:w-auto">
                    <input
                      ref={coordinatorSigInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCoordinatorSignatureUpload}
                      className="hidden"
                    />
                    <AccentButton onClick={() => coordinatorSigInputRef.current?.click()}>
                      Escolher arquivo
                    </AccentButton>
                    <p className="text-xs text-gray-500 mt-1 break-words">PNG ou JPG, fundo transparente se possível</p>
                  </div>
                </div>
              </div>
              <div className="min-w-0">
                <label className="block text-sm font-medium text-gray-700 mb-2">Carimbo da Instituição</label>
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <div className="w-40 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0">
                    {settings.school_stamp_url ? (
                      <img src={settings.school_stamp_url} alt="Carimbo da Instituição" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400 text-center px-2">Imagem do carimbo</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 w-full sm:w-auto">
                    <input
                      ref={stampInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleStampUpload}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <AccentButton onClick={() => stampInputRef.current?.click()}>
                        Escolher arquivo
                      </AccentButton>
                      {settings.school_stamp_url && (
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, school_stamp_url: '' })}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <TrashIcon className="w-4 h-4" /> Remover
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1 break-words">PNG ou JPG, fundo transparente se possível. Aparece no campo &quot;Carimbo da Instituição&quot; da Declaração de Matrícula.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Período letivo (Turmas) */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-4">
              <CalendarDaysIcon className="w-5 h-5" style={{ color: menuColor }} />
              Período letivo (Turmas)
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Define o nome e a quantidade de períodos usados no cadastro de turmas (ex.: Semestre = 2, Trimestre = 3, Bimestre = 4).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome do período</label>
                <input
                  type="text"
                  placeholder="Ex: Semestre, Trimestre, Bimestre, Módulo"
                  value={settings.period_label ?? 'Semestre'}
                  onChange={(e) => setSettings({ ...settings, period_label: e.target.value || 'Semestre' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantidade de períodos no ano</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  placeholder="Ex: 2 (semestre), 3 (trimestre), 4 (bimestre), 6"
                  value={settings.period_count ?? 2}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setSettings({ ...settings, period_count: (Number.isFinite(n) && n >= 1 && n <= 12) ? n : 2 });
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
                <p className="text-xs text-gray-500 mt-1">Digite a quantidade (ex.: 2 = semestre, 3 = trimestre, 4 = bimestre).</p>
              </div>
            </div>
          </div>

          {/* Calendário e tipos de aula */}
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-4">
              <CalendarDaysIcon className="w-5 h-5 text-orange-500" />
              Calendário e tipos de aula
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Define o horário exibido na Agenda Escolar e os tipos de aula (Presencial, Online, Híbrido, etc.) usados na Agenda e no Planejamento. “Exige link” mostra o campo de link; “Usa sala” mostra o campo de sala (no Híbrido o professor está na escola e também transmite).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hora inicial do calendário (Agenda)
                </label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={settings.agenda_start_hour ?? 7}
                  onChange={(e) => setSettings({ ...settings, agenda_start_hour: parseInt(e.target.value, 10) || 7 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hora final do calendário (Agenda)
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={settings.agenda_end_hour ?? 22}
                  onChange={(e) => setSettings({ ...settings, agenda_end_hour: parseInt(e.target.value, 10) || 22 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipos de aula (Agenda e Planejamento)
              </label>
              <div className="space-y-3">
                {(settings.event_types || DEFAULT_EVENT_TYPES).map((t, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      placeholder="Valor (ex: presencial)"
                      value={t.value}
                      onChange={(e) => {
                        const list = [...(settings.event_types || DEFAULT_EVENT_TYPES)];
                        list[idx] = { ...list[idx], value: e.target.value.toLowerCase().replace(/\s/g, '_') };
                        setSettings({ ...settings, event_types: list });
                      }}
                      className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Rótulo (ex: Presencial)"
                      value={t.label}
                      onChange={(e) => {
                        const list = [...(settings.event_types || DEFAULT_EVENT_TYPES)];
                        list[idx] = { ...list[idx], label: e.target.value };
                        setSettings({ ...settings, event_types: list });
                      }}
                      className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm"
                    />
                    <label className="flex items-center gap-1.5 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={t.hasLink}
                        onChange={(e) => {
                          const list = [...(settings.event_types || DEFAULT_EVENT_TYPES)];
                          list[idx] = { ...list[idx], hasLink: e.target.checked };
                          setSettings({ ...settings, event_types: list });
                        }}
                        className="w-4 h-4 text-orange-600 rounded"
                      />
                      Exige link
                    </label>
                    <label className="flex items-center gap-1.5 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={t.hasRoom !== false}
                        onChange={(e) => {
                          const list = [...(settings.event_types || DEFAULT_EVENT_TYPES)];
                          list[idx] = { ...list[idx], hasRoom: e.target.checked };
                          setSettings({ ...settings, event_types: list });
                        }}
                        className="w-4 h-4 text-orange-600 rounded"
                      />
                      Usa sala presencial
                    </label>
                    {(settings.event_types || DEFAULT_EVENT_TYPES).length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const list = (settings.event_types || DEFAULT_EVENT_TYPES).filter((_, i) => i !== idx);
                          setSettings({ ...settings, event_types: list });
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title="Remover tipo"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                <AccentButton
                  onClick={() => {
                    const list = [...(settings.event_types || DEFAULT_EVENT_TYPES), { value: 'novo', label: 'Novo', hasLink: false, hasRoom: true }];
                    setSettings({ ...settings, event_types: list });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5"
                >
                  <PlusIcon className="w-4 h-4" />
                  Adicionar tipo
                </AccentButton>
              </div>
            </div>
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status da aula (Agenda)
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Edite os nomes, adicione novos status e escolha uma cor para identificação visual.
              </p>
              <div className="space-y-3">
                {(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES).map((st, idx) => (
                  <div key={`${st.value}-${idx}`} className="flex flex-wrap items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      placeholder="Valor técnico (ex.: em_reposicao)"
                      value={st.value}
                      onChange={(e) => {
                        const list = [...(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES)];
                        list[idx] = { ...list[idx], value: normalizeToken(e.target.value) };
                        setSettings({ ...settings, agenda_event_statuses: list });
                      }}
                      className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Rótulo (ex.: Em reposição)"
                      value={st.label}
                      onChange={(e) => {
                        const list = [...(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES)];
                        list[idx] = { ...list[idx], label: e.target.value };
                        setSettings({ ...settings, agenda_event_statuses: list });
                      }}
                      className="flex-1 min-w-[180px] px-2 py-1.5 border border-gray-300 rounded text-sm"
                    />
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(st.color) ? st.color : '#64748b'}
                      onChange={(e) => {
                        const list = [...(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES)];
                        list[idx] = { ...list[idx], color: e.target.value };
                        setSettings({ ...settings, agenda_event_statuses: list });
                      }}
                      className="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                      title="Cor do status"
                    />
                    <input
                      type="text"
                      value={st.color}
                      placeholder="#RRGGBB"
                      onChange={(e) => {
                        const list = [...(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES)];
                        list[idx] = { ...list[idx], color: e.target.value.trim() };
                        setSettings({ ...settings, agenda_event_statuses: list });
                      }}
                      className="w-24 px-2 py-1.5 text-xs font-mono border border-gray-300 rounded-lg bg-white text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const target = (settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES)[idx];
                        if (['agendado', 'concluido', 'cancelado'].includes(target.value)) return;
                        const list = (settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES).filter((_, i) => i !== idx);
                        setSettings({ ...settings, agenda_event_statuses: list });
                      }}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-40"
                      title="Remover status"
                      disabled={['agendado', 'concluido', 'cancelado'].includes(st.value)}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <AccentButton
                  onClick={() => {
                    const list = [...(settings.agenda_event_statuses || DEFAULT_AGENDA_EVENT_STATUSES), { value: `status_${Date.now()}`, label: 'Novo status', color: '#64748b' }];
                    setSettings({ ...settings, agenda_event_statuses: list });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5"
                >
                  <PlusIcon className="w-4 h-4" />
                  Adicionar status
                </AccentButton>
              </div>
            </div>
          </div>

          {/* Botão Salvar */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 text-white rounded-lg hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: `linear-gradient(to right, ${menuColor}, ${hexToRgba(menuColor, 0.85)})` }}
            >
              {saving ? (
                <>
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                  Salvando...
                </>
              ) : saved ? (
                <>
                  <CheckIcon className="w-5 h-5" />
                  Salvo!
                </>
              ) : (
                'Salvar Configurações'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
