import { useState, useEffect, useRef, useMemo } from 'react';
import jsPDF from 'jspdf';
import type { Appointment, Patient, Professional, Package } from '../types';
import { appointmentService, patientService, professionalService, packageService, getPaymentMethods, getScheduleConfig, getDocumentSettings, getCashCategories } from '../services/secretariaService';
import { getEvents, currentUserHasPermission } from '../../../lib/storage';
import { getSecretariaRooms } from '../services/secretariaService';
import { getSchoolSettings } from '../../../features/documentos/services/documentService';
import { getTemplateMessage } from '../../../lib/whatsappUtils';
import { WhatsAppButton } from '../../../components/WhatsAppButton';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** ISO (YYYY-MM-DD) → pt-BR (DD/MM/AAAA) */
function formatDateToPtBr(iso: string): string {
  if (!iso || iso.length < 10) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

/** pt-BR (DD/MM/AAAA ou D/M/AA) → ISO (YYYY-MM-DD) ou null */
function parsePtBrToIso(s: string): string | null {
  const t = s.trim().replace(/\D/g, '');
  if (t.length === 8) {
    const d = t.slice(0, 2);
    const m = t.slice(2, 4);
    const y = t.slice(4, 8);
    const day = parseInt(d, 10);
    const month = parseInt(m, 10) - 1;
    const year = parseInt(y, 10);
    if (year < 1900 || year > 2100 || month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  if (t.length === 6) {
    const d = t.slice(0, 2);
    const m = t.slice(2, 4);
    const y = '20' + t.slice(4, 6);
    const day = parseInt(d, 10);
    const month = parseInt(m, 10) - 1;
    const year = parseInt(y, 10);
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return null;
}

/** Seletor de data em pt-BR com calendário ao clicar */
function DatePickerPtBr({
  value,
  onChange,
  placeholder = 'dd/mm/aaaa',
  id,
  className = '',
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  id?: string;
  className?: string;
}) {
  const [displayStr, setDisplayStr] = useState('');
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    if (value) {
      const [y, m] = value.slice(0, 10).split('-').map(Number);
      return new Date(y, (m || 1) - 1, 1);
    }
    return new Date();
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDisplayStr(formatDateToPtBr(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleBlur = () => {
    const iso = parsePtBrToIso(displayStr);
    if (iso) onChange(iso);
    else setDisplayStr(formatDateToPtBr(value));
  };

  const selectDay = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const startOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const endOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
  const firstDay = startOfMonth.getDay();
  const daysInMonth = endOfMonth.getDate();
  const prevMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const monthLabel = startOfMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  return (
    <div ref={ref} className="relative inline-block">
      <div className="flex items-stretch rounded-lg border border-gray-300 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          placeholder={placeholder}
          value={displayStr}
          onChange={(e) => setDisplayStr(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          className={`flex-1 min-w-0 rounded-l-lg border-0 focus:ring-0 text-sm ${className}`}
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="px-2.5 rounded-r-lg bg-gray-100 text-gray-600 hover:bg-gray-200 border-l border-gray-300"
          title="Abrir calendário"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="absolute z-50 mt-1 left-0 bg-white rounded-lg shadow-lg border border-gray-200 p-3 min-w-[260px]">
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={prevMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="text-sm font-medium capitalize">{monthLabel}</span>
            <button type="button" onClick={nextMonth} className="p-1 rounded hover:bg-gray-100 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-gray-500 mb-1">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div key={d} className="py-0.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {days.map((d, i) => {
              if (d === null) return <div key={`e-${i}`} />;
              const iso = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const isSelected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => selectDay(iso)}
                  className={`py-1.5 rounded text-sm ${isSelected ? 'btn-primary-dynamic' : 'text-gray-900 hover-accent-light'}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface PaymentMethodRow {
  id: string;
  name: string;
  label?: string;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRow[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [availableDurations, setAvailableDurations] = useState<number[]>([15, 30, 45, 60, 90, 120]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar' | 'report'>('list');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [listDateStart, setListDateStart] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [listDateEnd, setListDateEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [listSearchName, setListSearchName] = useState('');
  const [reportDateStart, setReportDateStart] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [reportDateEnd, setReportDateEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportAppointments, setReportAppointments] = useState<Appointment[]>([]);
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);

  const [cashCategories, setCashCategories] = useState<{id: string; name: string; type: string}[]>([]);
  const [newAppointment, setNewAppointment] = useState({
    patientId: '',
    professionalId: '',
    packageId: '',
    roomId: '',
    date: '',
    time: '',
    duration: 30,
    type: 'individual' as 'individual' | 'package',
    selectedPriceId: '',
    paymentStatus: 'pending' as 'pending' | 'paid' | 'cancelled',
    paymentMethod: '',
    cashCategory: '',
    observations: '',
  });
  
  const [selectedProfessionalPrices, setSelectedProfessionalPrices] = useState<any[]>([]);
  const [manualConsultationValue, setManualConsultationValue] = useState<number>(0);
  const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<'semanal' | 'quinzenal' | 'mensal'>('semanal');

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    getSchoolSettings().then((s) => setWhatsappTemplates(s?.whatsapp_templates));
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [selectedDate, viewMode, listDateStart, listDateEnd]);

  useEffect(() => {
    if (viewMode !== 'report') return;
    const start = new Date(reportDateStart + 'T00:00:00').getTime();
    const end = new Date(reportDateEnd + 'T23:59:59').getTime();
    appointmentService.list({ startDate: start, endDate: end }).then(setReportAppointments);
  }, [viewMode, reportDateStart, reportDateEnd]);

  const loadData = async () => {
    const [patientsList, professionalsList, packagesList, savedPaymentMethods, roomsData, scheduleConfig, cashCats] = await Promise.all([
      patientService.list(),
      professionalService.list(),
      packageService.list(),
      getPaymentMethods(),
      getSecretariaRooms(),
      getScheduleConfig(),
      getCashCategories(),
    ]);
    setPatients(patientsList);
    setProfessionals(professionalsList);
    setPackages(packagesList);
    setPaymentMethods(savedPaymentMethods);
    setRooms((roomsData || []).filter((r: { status?: string }) => r.status === 'ativo'));
    const entryCategories = (cashCats || []).filter((c: {type: string}) => c.type === 'entrada' || c.type === 'ambos');
    setCashCategories(entryCategories);
    if (scheduleConfig?.available_durations && scheduleConfig.available_durations.length > 0) {
      setAvailableDurations(scheduleConfig.available_durations);
      // Definir duração padrão para a primeira opção disponível se 30 não estiver na lista
      if (!scheduleConfig.available_durations.includes(30)) {
        setNewAppointment(prev => ({ ...prev, duration: scheduleConfig.available_durations[0] }));
      }
    }
    await loadAppointments();
  };

  const loadAppointments = async () => {
    let filters: any = {};
    if (viewMode === 'list') {
      const start = new Date(listDateStart + 'T00:00:00').getTime();
      const end = new Date(listDateEnd + 'T23:59:59').getTime();
      filters = { startDate: start, endDate: end };
    } else if (viewMode === 'calendar') {
      const d = new Date(selectedDate + 'T12:00:00');
      const day = d.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() + diff);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      filters = { startDate: weekStart.getTime(), endDate: weekEnd.getTime() };
    }
    const data = await appointmentService.list(filters);
    setAppointments(data);
  };

  const handleAddAppointment = async () => {
    const patient = patients.find(p => p.id === newAppointment.patientId);
    const room = rooms.find(r => r.id === newAppointment.roomId);
    if (!patient || !room) {
      alert('Por favor, selecione paciente e sala.');
      return;
    }
    if (newAppointment.type === 'individual') {
      const professional = professionals.find(p => p.id === newAppointment.professionalId);
      if (!professional) {
        alert('Por favor, selecione o profissional.');
        return;
      }
      const hasPrice = newAppointment.selectedPriceId || (manualConsultationValue > 0);
      if (!hasPrice) {
        alert('Informe o valor: selecione um preço do profissional ou digite o valor da consulta.');
        return;
      }
    } else {
      const packageItem = packages.find(p => p.id === newAppointment.packageId);
      if (!packageItem) {
        alert('Por favor, selecione o pacote.');
        return;
      }
    }

    const appointmentDateTime = new Date(`${newAppointment.date}T${newAppointment.time}`);
    const appointmentTimestamp = appointmentDateTime.getTime();

    const schoolEvents = getEvents();
    const hasSchoolConflict = schoolEvents.some((event: any) => {
      if (event.roomId !== newAppointment.roomId) return false;
      const eventStart = event.start;
      const eventEnd = event.end;
      const appointmentEnd = appointmentTimestamp + (newAppointment.duration * 60 * 1000);
      return appointmentTimestamp < eventEnd && appointmentEnd > eventStart;
    });
    if (hasSchoolConflict) {
      alert('Conflito detectado! Esta sala já está ocupada com aulas no horário selecionado.');
      return;
    }

    const hasAppointmentConflict = await appointmentService.checkRoomConflict(
      newAppointment.roomId,
      appointmentTimestamp,
      newAppointment.duration
    );
    if (hasAppointmentConflict) {
      const roomCap = room.capacity ?? 1;
      alert(`Capacidade da sala esgotada! A sala "${room.name}" comporta ${roomCap} atendimento(s) simultâneo(s) e já está lotada neste horário.`);
      return;
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    let appointmentData: any = {
      patientId: patient.id,
      patientName: patient.name,
      roomId: room.id,
      roomName: room.name,
      date: appointmentTimestamp,
      duration: newAppointment.duration,
      status: 'agendado',
      type: newAppointment.type,
      paymentStatus: newAppointment.paymentStatus,
      paymentMethod: newAppointment.paymentMethod || undefined,
      cashCategory: newAppointment.cashCategory || undefined,
      observations: newAppointment.observations,
      createdBy: currentUser.id || 'unknown',
    };

    if (newAppointment.type === 'individual') {
      const professional = professionals.find(p => p.id === newAppointment.professionalId)!;
      let selectedPrice = professional.prices?.find(p => p.id === newAppointment.selectedPriceId);
      console.log('[AppointmentsPage] selectedPriceId:', newAppointment.selectedPriceId, 'prices:', professional.prices, 'found:', selectedPrice);
      if (!selectedPrice && manualConsultationValue > 0) {
        selectedPrice = { id: 'manual', value: manualConsultationValue, description: 'Consulta' };
      }
      appointmentData.professionalId = professional.id;
      appointmentData.professionalName = professional.name;
      appointmentData.selectedPrice = selectedPrice;
    } else {
      const packageItem = packages.find(p => p.id === newAppointment.packageId)!;
      appointmentData.packageId = packageItem.id;
      appointmentData.packageName = packageItem.name;
      appointmentData.packageSessionsUsed = 1;
      // Estoque será decrementado uma única vez após criar as sessões
    }

    if (newAppointment.type === 'package' && recurrenceEnabled) {
      const packageItem = packages.find(p => p.id === newAppointment.packageId)!;
      const totalSessions = packageItem.sessions ?? 1;
      // Agendar todas as sessões do pacote (não limitar pelo estoque; 1 pacote = totalSessions agendamentos)
      const sessionsToSchedule = totalSessions;
      if (sessionsToSchedule <= 1) {
        const created = await appointmentService.create(appointmentData);
        resetForm();
        await loadAppointments();
        const packagesList = await packageService.list();
        setPackages(packagesList);
        if (created) {
          await generateAppointmentPDF(created);
          alert('Agendamento realizado! O comprovante foi baixado.');
        }
        return;
      }

      const freqDays = recurrenceFrequency === 'semanal' ? 7 : recurrenceFrequency === 'quinzenal' ? 14 : 30;
      let successCount = 0;
      const allCreated: Appointment[] = [];
      const conflictDates: string[] = [];

      for (let i = 0; i < sessionsToSchedule; i++) {
        const sessionDate = new Date(appointmentDateTime.getTime() + i * freqDays * 24 * 60 * 60 * 1000);
        const sessionTimestamp = sessionDate.getTime();

        const hasConflict = await appointmentService.checkRoomConflict(
          newAppointment.roomId,
          sessionTimestamp,
          newAppointment.duration
        );

        if (hasConflict) {
          conflictDates.push(sessionDate.toLocaleDateString('pt-BR'));
          continue;
        }

        const sessionData = {
          ...appointmentData,
          date: sessionTimestamp,
          packageSessionsUsed: i + 1,
        };

        const created = await appointmentService.create(sessionData);
        if (created) {
          successCount++;
          allCreated.push(created);
        }
      }

      // Decrementar estoque do pacote UMA vez (1 pacote vendido = 1 decremento)
      await packageService.updateStock(packageItem.id, -1);

      resetForm();
      await loadAppointments();
      const packagesList = await packageService.list();
      setPackages(packagesList);
      if (allCreated.length > 0) {
        await generateAppointmentPDF(allCreated[0], allCreated);
      }

      let msg = `${successCount} sessão(ões) agendada(s) com sucesso!`;
      if (conflictDates.length > 0) {
        msg += `\n\nDatas com conflito de sala (não agendadas):\n${conflictDates.join('\n')}`;
      }
      alert(msg);
      return;
    }

    console.log('[AppointmentsPage] Criando agendamento com dados:', JSON.stringify(appointmentData, null, 2));
    const created = await appointmentService.create(appointmentData);
    
    // Se for pacote sem recorrência, decrementar estoque aqui
    if (newAppointment.type === 'package') {
      const packageItem = packages.find(p => p.id === newAppointment.packageId)!;
      await packageService.updateStock(packageItem.id, -1);
    }
    
    resetForm();
    await loadAppointments();
    if (newAppointment.type === 'package') {
      const packagesList = await packageService.list();
      setPackages(packagesList);
    }
    if (created) {
      await generateAppointmentPDF(created);
      alert('Agendamento realizado! O comprovante foi baixado. Envie o PDF ao cliente.');
    }
  };

  const resetForm = () => {
    setNewAppointment({
      patientId: '',
      professionalId: '',
      packageId: '',
      roomId: '',
      date: '',
      time: '',
      duration: 30,
      type: 'individual',
      selectedPriceId: '',
      paymentStatus: 'pending',
      paymentMethod: '',
      cashCategory: '',
      observations: '',
    });
    setSelectedProfessionalPrices([]);
    setManualConsultationValue(0);
    setRecurrenceEnabled(false);
    setRecurrenceFrequency('semanal');
    setShowAddModal(false);
  };

  const handleProfessionalChange = (professionalId: string) => {
    setManualConsultationValue(0);
    const professional = professionals.find(p => p.id === professionalId);
    const prices = professional?.prices ?? [];
    setSelectedProfessionalPrices(prices);
    const autoPriceId = prices.length === 1 ? prices[0].id : '';
    setNewAppointment(prev => ({ ...prev, professionalId, selectedPriceId: autoPriceId }));
  };

  const handleTypeChange = (type: 'individual' | 'package') => {
    setNewAppointment({
      ...newAppointment,
      type,
      professionalId: '',
      packageId: '',
      selectedPriceId: ''
    });
    setSelectedProfessionalPrices([]);
  };

  const handleStatusChange = async (appointmentId: string, newStatus: Appointment['status']) => {
    await appointmentService.updateStatus(appointmentId, newStatus);
    await loadAppointments();
  };

  const handlePaymentStatusChange = async (appointmentId: string, paymentStatus: Appointment['paymentStatus'], paymentMethod?: string) => {
    await appointmentService.updatePaymentStatus(appointmentId, paymentStatus, paymentMethod);
    await loadAppointments();
  };

  const handleDeleteAppointment = async (id: string, patientName: string, date: number) => {
    const dateStr = new Date(date).toLocaleDateString('pt-BR');
    const timeStr = new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (!confirm(`Tem certeza que deseja excluir o agendamento de "${patientName}" para ${dateStr} às ${timeStr}? Esta ação não pode ser desfeita.`)) return;
    try {
      await appointmentService.delete(id);
      await loadAppointments();
      alert('Agendamento excluído com sucesso!');
    } catch (error) {
      alert(`Erro ao excluir agendamento: ${error}`);
    }
  };

  const generateAppointmentPDF = async (appointment: Appointment, recurringList?: Appointment[]) => {
    const settings = await getDocumentSettings();
    const companyName = settings?.company_name || 'Instituto Sol';
    const primaryColor = settings?.primary_color || '#f97316';
    const [r, g, b] = hexToRgb(primaryColor);
    const pdf = new jsPDF();
    const pageW = 210; // A4 width in mm
    const dateStr = new Date(appointment.date).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    const timeStr = new Date(appointment.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const packagePrice = appointment.type === 'package' && appointment.packageId
      ? packages.find((p) => p.id === appointment.packageId)?.price
      : undefined;
    const valorStr = appointment.type === 'individual' && appointment.selectedPrice
      ? `R$ ${appointment.selectedPrice.value.toFixed(2)}`
      : appointment.type === 'package'
        ? (packagePrice != null ? `R$ ${packagePrice.toFixed(2)}` : 'Pacote (valor conforme contrato)')
        : '—';

    pdf.setFillColor(r, g, b);
    pdf.rect(0, 0, pageW, 36, 'F');
    pdf.setTextColor(255, 255, 255);
    if (settings?.logo_base64) {
      try {
        const format = settings.logo_base64.includes('png') ? 'PNG' : 'JPEG';
        pdf.addImage(settings.logo_base64, format, 14, 6, 32, 24);
      } catch (_) {}
    }
    pdf.setFontSize(18);
    pdf.text(companyName, settings?.logo_base64 ? 52 : 14, 16);
    pdf.setFontSize(11);
    pdf.text('Comprovante de Agendamento', settings?.logo_base64 ? 52 : 14, 24);
    pdf.text('Apresente no dia do atendimento', settings?.logo_base64 ? 52 : 14, 30);

    pdf.setTextColor(0, 0, 0);
    let y = 44;
    const line = (label: string, value: string) => {
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(label, 14, y);
      pdf.setTextColor(0, 0, 0);
      pdf.text(value, 14, y + 6);
      y += 14;
    };
    line('Paciente', appointment.patientName);
    line('Data', dateStr);
    line('Horário', `${timeStr} (${appointment.duration} min)`);
    if (appointment.type === 'individual' && appointment.professionalName) {
      line('Profissional', appointment.professionalName);
      if (appointment.selectedPrice?.description) line('Serviço', appointment.selectedPrice.description);
    } else if (appointment.type === 'package' && appointment.packageName) {
      line('Pacote', appointment.packageName);
      if (appointment.packageSessionsUsed) line('Sessão', `#${appointment.packageSessionsUsed}`);
    }
    line('Valor', valorStr);
    line('Sala', appointment.roomName);
    line('Status', appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1));

    // Recorrência: listar todos os atendimentos agendados (1º em X, 2º em Y, ...)
    if (recurringList && recurringList.length > 1) {
      y += 4;
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text('Recorrência – datas agendadas:', 14, y);
      y += 6;
      pdf.setFontSize(9);
      pdf.setTextColor(0, 0, 0);
      const ordinals = ['1º', '2º', '3º', '4º', '5º', '6º', '7º', '8º', '9º', '10º'];
      const pageH = 297;
      for (let i = 0; i < recurringList.length; i++) {
        if (y > pageH - 20) {
          pdf.addPage();
          y = 20;
        }
        const a = recurringList[i];
        const ord = i < ordinals.length ? ordinals[i] : `${i + 1}º`;
        const d = new Date(a.date).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
        const t = new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        pdf.text(`${ord} atendimento em ${d} às ${t}`, 14, y);
        y += 6;
      }
      y += 4;
    }

    if (appointment.observations) {
      y += 4;
      pdf.setFontSize(9);
      pdf.setTextColor(100, 100, 100);
      pdf.text('Observações:', 14, y);
      pdf.setTextColor(0, 0, 0);
      pdf.text(appointment.observations, 14, y + 5);
      y += 14;
    }
    y = Math.max(y + 8, 115);
    pdf.setDrawColor(220, 220, 220);
    pdf.line(14, y, pageW - 14, y);
    y += 8;
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    pdf.text('Apresente este comprovante no dia do atendimento. Em caso de dúvidas, entre em contato com a secretaria.', 14, y);
    pdf.text(`Documento gerado em ${new Date().toLocaleString('pt-BR')} · ${companyName}`, 14, y + 5);

    const safeName = appointment.patientName.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30);
    pdf.save(`comprovante-agendamento-${safeName}-${new Date(appointment.date).toISOString().slice(0, 10)}.pdf`);
  };

  const getAppointmentValueStr = (appointment: Appointment) => {
    if (appointment.type === 'individual' && appointment.selectedPrice)
      return appointment.selectedPrice.value.toFixed(2);
    if (appointment.type === 'package' && appointment.packageId) {
      const p = packages.find((x) => x.id === appointment.packageId);
      return p?.price != null ? p.price.toFixed(2) : '—';
    }
    return '—';
  };

  const generateReportPDF = async () => {
    const settings = await getDocumentSettings();
    const companyName = settings?.company_name || 'Instituto Sol';
    const primaryColor = settings?.primary_color || '#f97316';
    const [r, g, b] = hexToRgb(primaryColor);
    const pdf = new jsPDF();
    const pageW = 210;
    let y = 10;

    pdf.setFillColor(r, g, b);
    pdf.rect(0, 0, pageW, 36, 'F');
    pdf.setTextColor(255, 255, 255);
    if (settings?.logo_base64) {
      try {
        const format = settings.logo_base64.includes('png') ? 'PNG' : 'JPEG';
        pdf.addImage(settings.logo_base64, format, 14, 6, 32, 24);
      } catch (_) {}
    }
    pdf.setFontSize(18);
    pdf.text(companyName, settings?.logo_base64 ? 52 : 14, 16);
    pdf.setFontSize(11);
    pdf.text('Relatório de Consultas', settings?.logo_base64 ? 52 : 14, 24);
    pdf.text(`Período: ${reportDateStart} a ${reportDateEnd} · ${reportAppointments.length} consulta(s)`, settings?.logo_base64 ? 52 : 14, 30);

    pdf.setTextColor(0, 0, 0);
    y = 44;
    pdf.setFontSize(9);
    const colW = [20, 36, 28, 18, 20, 22, 18, 14];
    const headers = ['Data', 'Paciente', 'Prof./Pacote', 'Horário', 'Valor', 'Pagamento', 'Sala', 'Status'];
    const drawRow = (row: string[], isHeader: boolean) => {
      if (isHeader) {
        pdf.setFillColor(245, 245, 245);
        pdf.rect(14, y - 4, pageW - 28, 8, 'F');
        pdf.setFont('helvetica', 'bold');
      }
      let x = 14;
      row.forEach((cell, i) => {
        pdf.text(cell.slice(0, 24), x, y + 2);
        x += colW[i];
      });
      pdf.setFont('helvetica', 'normal');
      y += 8;
    };
    drawRow(headers, true);
    pdf.setFontSize(8);
    reportAppointments.forEach((a) => {
      if (y > 270) {
        pdf.addPage();
        y = 10;
        drawRow(headers, true);
        pdf.setFontSize(8);
      }
      const tipo = a.type === 'individual' ? (a.professionalName || '—') : (a.packageName || 'Pacote');
      const valor = getAppointmentValueStr(a);
      drawRow([
        new Date(a.date).toLocaleDateString('pt-BR'),
        a.patientName.slice(0, 20),
        tipo.slice(0, 20),
        new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        valor === '—' ? '—' : `R$ ${valor}`,
        (a.paymentMethod || a.paymentStatus).replace('_', ' ').slice(0, 10),
        (a.roomName || '—').slice(0, 10),
        a.status.slice(0, 8)
      ], false);
    });
    pdf.save(`relatorio-consultas-${reportDateStart}-${reportDateEnd}.pdf`);
  };

  const exportReportCSV = () => {
    const headers = ['Data', 'Horário', 'Paciente', 'Tipo', 'Profissional/Pacote', 'Valor (R$)', 'Pagamento', 'Sala', 'Status', 'Observações'];
    const rows = reportAppointments.map((a) => {
      const tipo = a.type === 'individual' ? 'Individual' : 'Pacote';
      const nome = a.type === 'individual' ? (a.professionalName || '') : (a.packageName || '');
      const valor = getAppointmentValueStr(a);
      return [
        new Date(a.date).toLocaleDateString('pt-BR'),
        new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        `"${(a.patientName || '').replace(/"/g, '""')}"`,
        tipo,
        `"${nome.replace(/"/g, '""')}"`,
        valor === '—' ? '' : valor.replace('.', ','),
        (a.paymentMethod || a.paymentStatus || '').replace(/_/g, ' '),
        (a.roomName || '').replace(/"/g, '""'),
        a.status,
        `"${(a.observations || '').replace(/"/g, '""')}"`
      ];
    });
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-consultas-${reportDateStart}-${reportDateEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** PDF do dia (tela lista) – relatório de consultas da data selecionada, específico desta aba */
  const generateListDayPDF = async () => {
    const settings = await getDocumentSettings();
    const companyName = settings?.company_name || 'Instituto Sol';
    const primaryColor = settings?.primary_color || '#f97316';
    const [r, g, b] = hexToRgb(primaryColor);
    const pdf = new jsPDF();
    const pageW = 210;
    let y = 10;

    pdf.setFillColor(r, g, b);
    pdf.rect(0, 0, pageW, 36, 'F');
    pdf.setTextColor(255, 255, 255);
    if (settings?.logo_base64) {
      try {
        const format = settings.logo_base64.includes('png') ? 'PNG' : 'JPEG';
        pdf.addImage(settings.logo_base64, format, 14, 6, 32, 24);
      } catch (_) {}
    }
    pdf.setFontSize(18);
    pdf.text(companyName, settings?.logo_base64 ? 52 : 14, 16);
    pdf.setFontSize(11);
    pdf.text('Relatório de Consultas', settings?.logo_base64 ? 52 : 14, 24);
    pdf.text(`Período: ${new Date(listDateStart + 'T12:00:00').toLocaleDateString('pt-BR')} a ${new Date(listDateEnd + 'T12:00:00').toLocaleDateString('pt-BR')} · ${listDisplayAppointments.length} consulta(s)`, settings?.logo_base64 ? 52 : 14, 30);

    pdf.setTextColor(0, 0, 0);
    y = 44;
    pdf.setFontSize(9);
    const colW = [20, 36, 28, 18, 20, 22, 18, 14];
    const headers = ['Data', 'Paciente', 'Prof./Pacote', 'Horário', 'Valor', 'Pagamento', 'Sala', 'Status'];
    const drawRow = (row: string[], isHeader: boolean) => {
      if (isHeader) {
        pdf.setFillColor(245, 245, 245);
        pdf.rect(14, y - 4, pageW - 28, 8, 'F');
        pdf.setFont('helvetica', 'bold');
      }
      let x = 14;
      row.forEach((cell, i) => {
        pdf.text(cell.slice(0, 24), x, y + 2);
        x += colW[i];
      });
      pdf.setFont('helvetica', 'normal');
      y += 8;
    };
    drawRow(headers, true);
    pdf.setFontSize(8);
    listDisplayAppointments.forEach((a) => {
      if (y > 270) {
        pdf.addPage();
        y = 10;
        drawRow(headers, true);
        pdf.setFontSize(8);
      }
      const tipo = a.type === 'individual' ? (a.professionalName || '—') : (a.packageName || 'Pacote');
      const valor = getAppointmentValueStr(a);
      drawRow([
        new Date(a.date).toLocaleDateString('pt-BR'),
        a.patientName.slice(0, 20),
        tipo.slice(0, 20),
        new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        valor === '—' ? '—' : `R$ ${valor}`,
        (a.paymentMethod || a.paymentStatus).replace('_', ' ').slice(0, 10),
        (a.roomName || '—').slice(0, 10),
        a.status.slice(0, 8)
      ], false);
    });
    pdf.save(`relatorio-consultas-${listDateStart}-${listDateEnd}.pdf`);
  };

  /** CSV do dia (tela lista) – consultas da data selecionada */
  const exportListDayCSV = () => {
    const headers = ['Data', 'Horário', 'Paciente', 'Tipo', 'Profissional/Pacote', 'Valor (R$)', 'Pagamento', 'Sala', 'Status', 'Observações'];
    const rows = listDisplayAppointments.map((a) => {
      const tipo = a.type === 'individual' ? 'Individual' : 'Pacote';
      const nome = a.type === 'individual' ? (a.professionalName || '') : (a.packageName || '');
      const valor = getAppointmentValueStr(a);
      return [
        new Date(a.date).toLocaleDateString('pt-BR'),
        new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        `"${(a.patientName || '').replace(/"/g, '""')}"`,
        tipo,
        `"${nome.replace(/"/g, '""')}"`,
        valor === '—' ? '' : valor.replace('.', ','),
        (a.paymentMethod || a.paymentStatus || '').replace(/_/g, ' '),
        (a.roomName || '').replace(/"/g, '""'),
        a.status,
        `"${(a.observations || '').replace(/"/g, '""')}"`
      ];
    });
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consultas-${listDateStart}-${listDateEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canDeleteAppointments = currentUserHasPermission('delete_appointments');

  const getStatusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'agendado': return 'bg-blue-100 text-blue-800';
      case 'confirmado': return 'bg-green-100 text-green-800';
      case 'atendido': return 'bg-purple-100 text-purple-800';
      case 'faltou': return 'bg-red-100 text-red-800';
      case 'cancelado': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: Appointment['status']) => {
    switch (status) {
      case 'agendado': return '📅 Agendado';
      case 'confirmado': return '✅ Confirmado';
      case 'atendido': return '🩺 Atendido';
      case 'faltou': return '❌ Faltou';
      case 'cancelado': return '🚫 Cancelado';
      default: return status;
    }
  };

  /** Na lista: consultas do período filtradas por nome (paciente, profissional ou pacote) */
  const listDisplayAppointments = listSearchName.trim()
    ? appointments.filter((a) => {
        const q = listSearchName.toLowerCase();
        const patient = (a.patientName || '').toLowerCase();
        const professional = (a.professionalName || '').toLowerCase();
        const packageName = (a.packageName || '').toLowerCase();
        return patient.includes(q) || professional.includes(q) || packageName.includes(q);
      })
    : appointments;

  // Horários: vêm da configuração (Configurações > Horários) ou padrão 08:00–18:00 a cada 30 min
  const defaultSlots = (() => {
    const s: string[] = [];
    for (let h = 8; h <= 18; h++) for (let m = 0; m < 60; m += 30) s.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    return s;
  })();
  const [timeSlots, setTimeSlots] = useState<string[]>(defaultSlots);
  useEffect(() => {
    (async () => {
      const config = await getScheduleConfig();
      const start = config?.start_time ?? '08:00';
      const end = config?.end_time ?? '18:00';
      const interval = config?.interval_minutes ?? 30;
      const [sH, sM] = start.split(':').map(Number);
      const [eH, eM] = end.split(':').map(Number);
      const startMin = sH * 60 + (sM || 0);
      const endMin = eH * 60 + (eM || 0);
      const slots: string[] = [];
      for (let m = startMin; m < endMin; m += interval) {
        const h = Math.floor(m / 60);
        const min = m % 60;
        slots.push(`${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`);
      }
      if (slots.length) setTimeSlots(slots);
    })();
  }, []);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              📅 Agenda de Consultas
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Agendamento de consultas médicas e procedimentos ambulatoriais
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <button
              onClick={() => setViewMode(viewMode === 'list' ? 'calendar' : viewMode === 'calendar' ? 'report' : 'list')}
              className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              {viewMode === 'list' ? '📊 Ver Calendário' : viewMode === 'calendar' ? '📋 Relatório' : '📅 Ver Lista'}
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="w-full sm:w-auto px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
            >
              ➕ Nova Consulta
            </button>
          </div>
        </div>
      </div>

      {/* Relatório por período */}
      {viewMode === 'report' ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data inicial</label>
              <DatePickerPtBr
                value={reportDateStart}
                onChange={setReportDateStart}
                placeholder="dd/mm/aaaa"
                className="px-3 py-2 w-full sm:min-w-[120px]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data final</label>
              <DatePickerPtBr
                value={reportDateEnd}
                onChange={setReportDateEnd}
                placeholder="dd/mm/aaaa"
                className="px-3 py-2 w-full sm:min-w-[120px]"
              />
            </div>
            <button
              onClick={generateReportPDF}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
            >
              📄 Exportar PDF
            </button>
            <button
              onClick={exportReportCSV}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
            >
              📊 Exportar CSV
            </button>
          </div>
          <div className="px-4 sm:px-6 py-2 border-b border-gray-200">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">
              Consultas de {new Date(reportDateStart + 'T00:00:00').toLocaleDateString('pt-BR')} a {new Date(reportDateEnd + 'T00:00:00').toLocaleDateString('pt-BR')} ({reportAppointments.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Horário</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Paciente</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tipo/Profissional</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valor</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Pagamento</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Sala</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reportAppointments.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm text-gray-900">{new Date(a.date).toLocaleDateString('pt-BR')}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{new Date(a.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{a.patientName}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {a.type === 'individual' ? (a.professionalName || '—') : (a.packageName || 'Pacote')}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {getAppointmentValueStr(a) === '—' ? '—' : `R$ ${getAppointmentValueStr(a)}`}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-500">{(a.paymentMethod || a.paymentStatus || '').replace(/_/g, ' ')}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{a.roomName}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{a.status}</td>
                  </tr>
                ))}
                {reportAppointments.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      Nenhuma consulta no período selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
      {/* Filtros (lista: período e busca por nome) */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 flex-wrap">
          <div className="w-full sm:w-auto">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data inicial
            </label>
            <DatePickerPtBr
              value={listDateStart}
              onChange={setListDateStart}
              placeholder="dd/mm/aaaa"
              className="px-3 py-2 w-full min-w-[120px]"
            />
          </div>
          <div className="w-full sm:w-auto">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data final
            </label>
            <DatePickerPtBr
              value={listDateEnd}
              onChange={setListDateEnd}
              placeholder="dd/mm/aaaa"
              className="px-3 py-2 w-full min-w-[120px]"
            />
          </div>
          <div>
            <button
              onClick={() => {
                const today = new Date().toISOString().slice(0, 10);
                setListDateStart(today);
                setListDateEnd(today);
              }}
              className="w-full sm:w-auto px-4 py-2 btn-accent-light rounded-lg transition-colors text-sm"
            >
              Hoje
            </button>
          </div>
          <div className="w-full sm:w-auto min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buscar por nome
            </label>
            <input
              type="text"
              value={listSearchName}
              onChange={(e) => setListSearchName(e.target.value)}
              placeholder="Paciente, profissional ou pacote..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            />
          </div>
          {viewMode === 'list' && (
            <>
              <button
                onClick={generateListDayPDF}
                className="w-full sm:w-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
              >
                📄 Exportar PDF
              </button>
              <button
                onClick={exportListDayCSV}
                className="w-full sm:w-auto px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                📊 Exportar CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Lista de Consultas do dia ou Calendário */}
      {viewMode === 'list' ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">
              Consultas de {new Date(listDateStart + 'T00:00:00').toLocaleDateString('pt-BR')} a {new Date(listDateEnd + 'T00:00:00').toLocaleDateString('pt-BR')} ({listDisplayAppointments.length})
            </h2>
          </div>
          
          {/* Desktop Table - Hidden on mobile */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Horário
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Paciente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo/Profissional
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pagamento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sala
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    WhatsApp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {listDisplayAppointments.map((appointment) => {
                  const patient = patientMap.get(appointment.patientId);
                  const consultaData = new Date(appointment.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + new Date(appointment.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                  return (
                  <tr key={appointment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {new Date(appointment.date).toLocaleTimeString('pt-BR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </div>
                      <div className="text-xs text-gray-500">
                        {appointment.duration} min
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {appointment.patientName}
                      </div>
                      {appointment.observations && (
                        <div className="text-xs text-gray-500 mt-1">
                          💬 {appointment.observations}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {appointment.type === 'individual' ? (
                        <div>
                          <div className="text-sm text-gray-900">
                            👩‍⚕️ {appointment.professionalName}
                          </div>
                          {appointment.selectedPrice && (
                            <div className="text-xs text-gray-500">
                              {appointment.selectedPrice.description}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="text-sm text-gray-900">
                            📦 {appointment.packageName}
                          </div>
                          <div className="text-xs text-gray-500">
                            Sessão {appointment.packageSessionsUsed || 1}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {appointment.type === 'individual' && appointment.selectedPrice ? (
                        <div className="text-sm font-medium text-green-600">
                          R$ {appointment.selectedPrice.value.toFixed(2)}
                        </div>
                      ) : appointment.type === 'package' ? (
                        <div className="text-sm font-medium text-blue-600">
                          Pacote
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400">
                          Não definido
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        <select
                          value={appointment.paymentStatus}
                          onChange={(e) => {
                            const newPaymentStatus = e.target.value as Appointment['paymentStatus'];
                            if (newPaymentStatus === 'paid' && !appointment.paymentMethod) {
                              // Se marcar como pago e não tem método de pagamento, pedir para escolher
                              const method = prompt('Escolha o método de pagamento:\n1 - Dinheiro\n2 - Cartão de Débito\n3 - Cartão de Crédito\n4 - PIX\n5 - Transferência\n6 - Cheque\n\nDigite o número:');
                              const methodMap: { [key: string]: string } = {
                                '1': 'dinheiro',
                                '2': 'cartao_debito',
                                '3': 'cartao_credito',
                                '4': 'pix',
                                '5': 'transferencia',
                                '6': 'cheque'
                              };
                              const paymentMethod = methodMap[method || '1'] || 'dinheiro';
                              handlePaymentStatusChange(appointment.id, newPaymentStatus, paymentMethod);
                            } else {
                              // Ao mudar para Pendente ou Cancelado, não enviar método (será limpo no backend)
                              const methodToSend = newPaymentStatus === 'paid' ? appointment.paymentMethod : undefined;
                              handlePaymentStatusChange(appointment.id, newPaymentStatus, methodToSend);
                            }
                          }}
                          className={`text-xs font-semibold rounded-full px-2 py-1 border-0 ${
                            appointment.paymentStatus === 'paid' 
                              ? 'bg-green-100 text-green-800' 
                              : appointment.paymentStatus === 'cancelled'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          <option value="pending">🕐 Pendente</option>
                          <option value="paid">✅ Pago</option>
                          <option value="cancelled">❌ Cancelado</option>
                        </select>
                        {appointment.paymentStatus === 'paid' && appointment.paymentMethod && (
                          <span className="text-xs text-gray-500">
                            {appointment.paymentMethod.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {appointment.roomName}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                        <WhatsAppButton
                          phone={patient?.phone || ''}
                          message={getTemplateMessage(whatsappTemplates, 'paciente_consulta', {
                            nome: appointment.patientName || '',
                            data: consultaData,
                          })}
                          title="Lembrete de consulta"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          value={appointment.status}
                          onChange={(e) => handleStatusChange(appointment.id, e.target.value as any)}
                          className={`text-xs font-semibold rounded-full px-2 py-1 border-0 ${getStatusColor(appointment.status)}`}
                        >
                        <option value="agendado">Agendado</option>
                        <option value="confirmado">Confirmado</option>
                        <option value="atendido">Atendido</option>
                        <option value="faltou">Faltou</option>
                        <option value="cancelado">Cancelado</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => generateAppointmentPDF(appointment)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                          title="Emitir comprovante para o cliente"
                        >
                          📄 Comprovante
                        </button>
                        {canDeleteAppointments && (
                          <button
                            onClick={() => handleDeleteAppointment(appointment.id, appointment.patientName, appointment.date)}
                            className="text-red-600 hover:text-red-900"
                            title="Excluir agendamento"
                          >
                            🗑️ Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards - Hidden on desktop */}
          <div className="md:hidden divide-y divide-gray-200">
            {listDisplayAppointments.map((appointment) => {
              const patient = patientMap.get(appointment.patientId);
              const consultaData = new Date(appointment.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' às ' + new Date(appointment.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
              return (
              <div key={appointment.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-medium text-gray-900">
                        {appointment.patientName}
                      </h3>
                      <span className="text-xs font-medium text-orange-600">
                        {new Date(appointment.date).toLocaleTimeString('pt-BR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {appointment.professionalName} • {appointment.roomName}
                    </p>
                    {appointment.observations && (
                      <p className="text-xs text-gray-500 mt-1">
                        💬 {appointment.observations}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(appointment.status)}`}>
                    {getStatusLabel(appointment.status)}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">Duração:</span>
                    <span className="text-sm text-gray-900">{appointment.duration} min</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">Alterar Status:</span>
                    <select
                      value={appointment.status}
                      onChange={(e) => handleStatusChange(appointment.id, e.target.value as any)}
                      className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                    >
                      <option value="agendado">Agendado</option>
                      <option value="confirmado">Confirmado</option>
                      <option value="atendido">Atendido</option>
                      <option value="faltou">Faltou</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>
                  
                  <div className="flex justify-end gap-2 pt-2 flex-wrap">
                    <WhatsAppButton
                      phone={patient?.phone || ''}
                      message={getTemplateMessage(whatsappTemplates, 'paciente_consulta', {
                        nome: appointment.patientName || '',
                        data: consultaData,
                      })}
                      title="Lembrete de consulta"
                      className="!py-1 !px-2 text-xs"
                    />
                    <button
                      onClick={() => generateAppointmentPDF(appointment)}
                      className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                    >
                      📄 Comprovante
                    </button>
                    {canDeleteAppointments && (
                      <button
                        onClick={() => handleDeleteAppointment(appointment.id, appointment.patientName, appointment.date)}
                        className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
          
          {listDisplayAppointments.length === 0 && (
            <div className="text-center py-12">
              <span className="text-4xl mb-4 block">📅</span>
              <p className="text-gray-500">
                Nenhuma consulta agendada neste período
              </p>
              {listSearchName.trim() && (
                <p className="text-sm text-gray-400 mt-1">Tente outro nome ou limpe a busca.</p>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Visualização em Calendário */
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="mb-4 sm:mb-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
              📅 Calendário da Semana
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Visualização semanal com navegação entre as semanas
            </p>
          </div>
          
          {/* Navegação de semana */}
          <div className="flex flex-col sm:flex-row items-center justify-between mb-4 sm:mb-6 gap-4">
            <button
              onClick={() => {
                const currentDate = new Date(selectedDate);
                currentDate.setDate(currentDate.getDate() - 7);
                setSelectedDate(currentDate.toISOString().split('T')[0]);
              }}
              className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              ← Semana Anterior
            </button>
            
            <h3 className="text-sm sm:text-lg font-medium text-gray-900 text-center">
              Semana de {new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR')}
            </h3>
            
            <button
              onClick={() => {
                const currentDate = new Date(selectedDate);
                currentDate.setDate(currentDate.getDate() + 7);
                setSelectedDate(currentDate.toISOString().split('T')[0]);
              }}
              className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              Próxima Semana →
            </button>
          </div>

          {/* Grade de calendário */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-4">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
              <div key={day} className="text-center py-2 font-medium text-gray-700 bg-gray-50 rounded-lg text-xs sm:text-sm">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: 7 }, (_, i) => {
              const date = new Date(selectedDate + 'T00:00:00');
              const dayOfWeek = date.getDay();
              date.setDate(date.getDate() - dayOfWeek + i);
              
              const isSelected = date.toISOString().split('T')[0] === selectedDate;
              const isToday = date.toISOString().split('T')[0] === new Date().toISOString().split('T')[0];
              
              const dayAppointments = appointments.filter(apt => {
                const aptDate = new Date(apt.date).toISOString().split('T')[0];
                return aptDate === date.toISOString().split('T')[0];
              });
              
              return (
                <div
                  key={i}
                  onClick={() => setSelectedDate(date.toISOString().split('T')[0])}
                  className={`min-h-[100px] sm:min-h-[120px] p-2 sm:p-3 rounded-lg cursor-pointer border-2 transition-all ${
                    isSelected 
                      ? 'border-orange-500 bg-orange-50' 
                      : isToday
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className={`text-center mb-2 ${isToday ? 'font-bold text-blue-600' : 'text-gray-900'}`}>
                    <div className="text-sm sm:text-lg">{date.getDate()}</div>
                    <div className="text-xs text-gray-500">
                      {date.toLocaleDateString('pt-BR', { month: 'short' })}
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    {dayAppointments.slice(0, 3).map((apt) => (
                      <div
                        key={apt.id}
                        className={`text-xs p-1 rounded text-white text-center ${
                          apt.status === 'agendado' ? 'bg-blue-500' :
                          apt.status === 'confirmado' ? 'bg-green-500' :
                          apt.status === 'atendido' ? 'bg-purple-500' :
                          apt.status === 'faltou' ? 'bg-red-500' :
                          'bg-gray-500'
                        }`}
                      >
                        <div className="hidden sm:block">
                          {new Date(apt.date).toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })} - {apt.patientName.split(' ')[0]}
                        </div>
                        <div className="sm:hidden">
                          {new Date(apt.date).toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </div>
                    ))}
                    
                    {dayAppointments.length > 3 && (
                      <div className="text-xs text-gray-500 text-center">
                        +{dayAppointments.length - 3} mais
                      </div>
                    )}
                    
                    {dayAppointments.length === 0 && (
                      <div className="text-xs text-gray-400 text-center py-2 hidden sm:block">
                        Sem consultas
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="mt-4 sm:mt-6 flex flex-wrap gap-2 sm:gap-4 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              <span className="text-xs text-gray-600">Agendado</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span className="text-xs text-gray-600">Confirmado</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-purple-500 rounded"></div>
              <span className="text-xs text-gray-600">Atendido</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded"></div>
              <span className="text-xs text-gray-600">Faltou</span>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal Nova Consulta */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
              Nova Consulta
            </h3>
            
            <div className="space-y-6">
              {/* Tipo de Atendimento */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Tipo de Atendimento *
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="type"
                      value="individual"
                      checked={newAppointment.type === 'individual'}
                      onChange={(e) => handleTypeChange(e.target.value as 'individual' | 'package')}
                      className="mr-2"
                    />
                    <span className="text-sm">👩‍⚕️ Consulta Individual</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="type"
                      value="package"
                      checked={newAppointment.type === 'package'}
                      onChange={(e) => handleTypeChange(e.target.value as 'individual' | 'package')}
                      className="mr-2"
                    />
                    <span className="text-sm">📦 Pacote/Plano de Atendimento</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Paciente *
                  </label>
                  <select
                    value={newAppointment.patientId}
                    onChange={(e) => setNewAppointment({ ...newAppointment, patientId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    <option value="">Selecione um paciente</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.name} - {patient.document}
                      </option>
                    ))}
                  </select>
                </div>

                {newAppointment.type === 'individual' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Profissional *
                    </label>
                    <select
                      value={newAppointment.professionalId}
                      onChange={(e) => handleProfessionalChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                    >
                      <option value="">Selecione um profissional</option>
                      {professionals.filter(p => p.isActive).map(professional => (
                        <option key={professional.id} value={professional.id}>
                          {professional.name} - {professional.specialty}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pacote/Plano *
                    </label>
                    <select
                      value={newAppointment.packageId}
                      onChange={(e) => setNewAppointment({ ...newAppointment, packageId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                    >
                      <option value="">Selecione um pacote</option>
                      {packages.filter(p => p.isActive).map(pkg => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.name} - R$ {pkg.price.toFixed(2)} ({pkg.sessions} sessões) - Estoque: {pkg.stockQuantity}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Preço do Serviço - consultas individuais: preços do profissional e/ou valor manual (ajuste/desconto) */}
                {newAppointment.type === 'individual' && newAppointment.professionalId && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Valor da consulta *
                    </label>
                    {selectedProfessionalPrices.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        {selectedProfessionalPrices.map(price => (
                          <label key={price.id} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                            <input
                              type="radio"
                              name="selectedPrice"
                              value={price.id}
                              checked={newAppointment.selectedPriceId === price.id && !(manualConsultationValue > 0)}
                              onChange={(e) => { setNewAppointment({ ...newAppointment, selectedPriceId: e.target.value }); setManualConsultationValue(0); }}
                              className="mr-3"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-green-600">R$ {price.value.toFixed(2)}</div>
                              <div className="text-sm text-gray-600">{price.description}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-600 mb-2">
                        {selectedProfessionalPrices.length > 0
                          ? 'Ou ajuste o valor / desconto (ex.: mais barato para aluno):'
                          : 'Profissional sem preços cadastrados. Informe o valor:'}
                      </p>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={manualConsultationValue || ''}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value) || 0;
                          setManualConsultationValue(v);
                          if (v > 0) setNewAppointment(prev => ({ ...prev, selectedPriceId: '' }));
                        }}
                        placeholder="Ex: 150,00 ou 120,00 com desconto"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sala/Ambiente *
                  </label>
                  <select
                    value={newAppointment.roomId}
                    onChange={(e) => setNewAppointment({ ...newAppointment, roomId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    <option value="">Selecione uma sala</option>
                    {rooms.map(room => (
                      <option key={room.id} value={room.id}>
                        {room.name} (Cap: {room.capacity ?? 1})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duração (minutos)
                  </label>
                  <select
                    value={newAppointment.duration}
                    onChange={(e) => setNewAppointment({ ...newAppointment, duration: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    {availableDurations.map(dur => (
                      <option key={dur} value={dur}>{dur} minutos</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={newAppointment.date}
                    onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Horário *
                  </label>
                  <select
                    value={newAppointment.time}
                    onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  >
                    <option value="">Selecione um horário</option>
                    {timeSlots.map(time => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Recorrência (apenas pacotes com múltiplas sessões) */}
              {newAppointment.type === 'package' && (() => {
                const pkg = packages.find(p => p.id === newAppointment.packageId);
                const totalSessions = pkg?.sessions ?? 0;
                return totalSessions > 1 ? (
                  <div className="border-t pt-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">🔁 Recorrência (Pacote com {totalSessions} sessões)</h4>
                    <div className="flex items-center gap-3 mb-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={recurrenceEnabled}
                          onChange={(e) => setRecurrenceEnabled(e.target.checked)}
                          className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                        />
                        <span className="text-sm text-gray-700">Agendar todas as sessões automaticamente</span>
                      </label>
                    </div>
                    {recurrenceEnabled && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Frequência</label>
                          <select
                            value={recurrenceFrequency}
                            onChange={(e) => setRecurrenceFrequency(e.target.value as any)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                          >
                            <option value="semanal">Semanal (a cada 7 dias)</option>
                            <option value="quinzenal">Quinzenal (a cada 14 dias)</option>
                            <option value="mensal">Mensal (a cada 30 dias)</option>
                          </select>
                        </div>
                        <div className="flex items-end">
                          <p className="text-xs text-gray-500">
                            Serão agendadas até <strong>{totalSessions}</strong> sessões a partir da data selecionada.
                            Datas com conflito de sala serão ignoradas.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null;
              })()}

              {/* Informações de Pagamento */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4">💰 Informações de Pagamento</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status do Pagamento *
                    </label>
                    <select
                      value={newAppointment.paymentStatus}
                      onChange={(e) => setNewAppointment({ ...newAppointment, paymentStatus: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                    >
                      <option value="pending">🕐 Pendente</option>
                      <option value="paid">✅ Pago</option>
                      <option value="cancelled">❌ Cancelado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Categoria de Lançamento (Caixa)
                    </label>
                    <select
                      value={newAppointment.cashCategory}
                      onChange={(e) => setNewAppointment({ ...newAppointment, cashCategory: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                    >
                      <option value="">Selecione a categoria</option>
                      {cashCategories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Categoria usada no lançamento do caixa ao marcar como pago.</p>
                  </div>

                  {newAppointment.paymentStatus === 'paid' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Forma de Pagamento *
                      </label>
                      <select
                        value={newAppointment.paymentMethod}
                        onChange={(e) => setNewAppointment({ ...newAppointment, paymentMethod: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                      >
                        <option value="">Selecione a forma de pagamento</option>
                        {paymentMethods.map(method => (
                          <option key={method.id} value={method.name}>
                            {method.label ?? method.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Observações
                </label>
                <textarea
                  value={newAppointment.observations}
                  onChange={(e) => setNewAppointment({ ...newAppointment, observations: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm resize-none"
                  placeholder="Observações sobre a consulta..."
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={resetForm}
                className="w-full sm:flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddAppointment}
                disabled={
                  !newAppointment.patientId || 
                  !newAppointment.roomId || 
                  !newAppointment.date || 
                  !newAppointment.time ||
                  (newAppointment.type === 'individual' && (!newAppointment.professionalId || (!newAppointment.selectedPriceId && !(manualConsultationValue > 0)))) ||
                  (newAppointment.type === 'package' && !newAppointment.packageId) ||
                  (newAppointment.paymentStatus === 'paid' && !newAppointment.paymentMethod)
                }
                className="w-full sm:flex-1 px-4 py-2 btn-primary-dynamic rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                Agendar Consulta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
