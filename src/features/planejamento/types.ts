// Tipos para o sistema de Planejamento de Aulas

export interface PlanningInterest {
  professorId: string;
  professorName: string;
  available: boolean;
  message?: string;
  timestamp: number;
}

export interface PlanningLesson {
  id: string;
  title: string;
  description?: string;
  disciplinaId: string;
  disciplinaName: string;
  turmaId: string;
  turmaName: string;
  courseId: string;
  courseName: string;
  date: number;
  endDate: number;
  duration: number;
  startTime?: string;
  endTime?: string;
  roomId?: string;
  roomName?: string;
  /** Tipo de aula (presencial, online, hibrido ou outro cadastrado em Configurações da Escola). */
  modality?: string;
  location?: string;
  requirements?: string;
  status: 'em_selecao' | 'professor_selecionado' | 'concluido' | 'cancelado';
  eligibleProfessors: string[];
  professorSelecionadoId?: string;
  professorSelecionadoName?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: number;
  updatedAt: number;
  agendaEventId?: string;
  hasRecurrence?: boolean;
  repetitions?: number;
  weekDays?: number[];
  recurrenceType?: 'weekly' | 'weekend';
  interests?: PlanningInterest[];
  /** userId -> voto (com comentário e nome de quem votou; uso interno, não vai para agenda) */
  votes?: { [userId: string]: VoteEntry };
  /** Total de vagas da turma nesta aula (controle interno do planejamento; não aparece para o professor) */
  totalVagas?: number | null;
  /** Vagas ainda disponíveis (controle interno do planejamento; não aparece para o professor) */
  vagasDisponiveis?: number | null;
}

export interface VoteEntry {
  professorId: string;
  comment?: string;
  voterName?: string;
  votedAt?: number;
}

export interface PlanningFilters {
  disciplinaId?: string;
  turmaId?: string;
  courseId?: string;
  status?: PlanningLesson['status'];
  startDate?: number;
  endDate?: number;
  professorId?: string;
}

export interface PlanningStats {
  total: number;
  emSelecao: number;
  professorSelecionado: number;
  concluido: number;
  cancelado: number;
}
