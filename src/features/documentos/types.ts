// =============================================
// TIPOS DO MÓDULO DE DOCUMENTOS
// =============================================

// Tipos de documentos disponíveis
export type DocumentType = 'carteirinha' | 'contrato' | 'historico' | 'boletim' | 'declaracao' | 'declaracao_matricula_pos' | 'atestado' | 'ficha_matricula' | 'termo_quitacao' | 'requerimento_cancelamento' | 'requerimento_cancelamento_tx_quitada' | 'termo_trancamento' | 'termo_trancamento_ped_fin' | 'autorizacao_imagem' | 'declaracao_conclusao' | 'certificado_conclusao' | 'lista_chamada' | 'plano_estudos' | 'grade_horarios' | 'ficha_cadastral' | 'grade_curso' | 'diario_classe';

/** Instituição certificadora (Declaração de Matrícula - Pós). */
export interface CertifyingInstitution {
  id: string;
  name: string;
  legal_name?: string;
  cnpj: string;
  mec_portaria: string;
  logo_url?: string;
}

/** Modelo editável da Declaração de Matrícula - Pós. */
export interface DeclaracaoMatriculaPosTemplateConfig {
  document_title: string;
  body: string;
  line_workload: string;
  line_start: string;
  line_duration: string;
  closing: string;
  polo_text: string;
  polo_name: string;
  director_title: string;
}

// Tipo de aula (Agenda e Planejamento usam a mesma fonte)
export interface EventTypeConfig {
  value: string;
  label: string;
  /** Exibe campo de link da reunião (ex.: Online, Híbrido). */
  hasLink: boolean;
  /** Exibe campo de sala presencial (ex.: Presencial, Híbrido — no híbrido o professor está na escola e também transmite). */
  hasRoom?: boolean;
}

export interface AgendaStatusConfig {
  value: string;
  label: string;
  /** Cor do status em hex (#RRGGBB). */
  color: string;
}

export interface ContactChannelConfig {
  id: string;
  type: string;
  phone: string;
  message: string;
}

/** Template de mensagem WhatsApp (usado em Alunos, Inadimplência, etc.). Placeholders: {{nome}}, {{curso}}, {{valor}}, etc. */
export interface WhatsAppTemplate {
  key: string;
  label: string;
  message: string;
}

/** Modalidade da matrícula (Curso livre, Pós, extensão…). O `id` é gravado em `student_enrollments.enrollment_program_type`. */
export interface EnrollmentProgramTypeConfig {
  id: string;
  name: string;
  /** Cor do selo (hex #RRGGBB), ex.: listagem de alunos na turma. */
  color: string;
}

/** Opções-base para identificar o formato de realização da matrícula. */
export const DEFAULT_ENROLLMENT_ATTENDANCE_TYPES: EnrollmentProgramTypeConfig[] = [
  { id: 'presencial', name: 'Presencial', color: '#16a34a' },
  { id: 'online', name: 'Online', color: '#2563eb' },
  { id: 'hibrido', name: 'Híbrido', color: '#7c3aed' },
];

export const DEFAULT_ENROLLMENT_PROGRAM_TYPES: EnrollmentProgramTypeConfig[] = [
  { id: 'curso_livre', name: 'Curso livre', color: '#64748b' },
  { id: 'pos_graduacao', name: 'Pós-graduação', color: '#a855f7' },
];

// Configurações da escola
export interface SchoolSettings {
  id: string;
  name: string;
  cnpj?: string;
  address?: string;
  city?: string;
  state?: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  director_name?: string;
  coordinator_name?: string;
  /** Imagem da assinatura do(a) diretor(a) para documentos (base64 ou URL). */
  director_signature_url?: string;
  /** Imagem da assinatura do(a) coordenador(a) para documentos (base64 ou URL). */
  coordinator_signature_url?: string;
  /** Imagem do carimbo da instituição para documentos (base64 ou URL). */
  school_stamp_url?: string;
  /** Hora inicial do calendário da agenda (0-24). Default 7. */
  agenda_start_hour?: number;
  /** Hora final do calendário da agenda (0-24). Default 22. */
  agenda_end_hour?: number;
  /** Tipos de aula (Presencial, Online, Híbrido etc.). No código é array; no Supabase pode ser string JSON. */
  event_types?: EventTypeConfig[];
  /** Status disponíveis para aulas da agenda (com cor visual). */
  agenda_event_statuses?: AgendaStatusConfig[];
  /** Nome do período letivo usado nas turmas: "Semestre", "Trimestre", "Bimestre" ou outro (ex.: "Módulo"). */
  period_label?: string;
  /** Quantidade de períodos no ano (2 = semestre, 3 = trimestre, 4 = bimestre, etc.). */
  period_count?: number;
  /** Imagem do banner na tela de login (anúncios, cursos novos, recados). */
  login_banner_image_url?: string;
  /** Se preenchido, o banner do login será clicável e abrirá este link. */
  login_banner_link?: string;
  /** Texto exibido abaixo do nome/logo na tela de login (ex.: "Acesse sua conta para acompanhar..."). */
  login_subtitle?: string;
  /** Cor principal do painel esquerdo do login (hex, ex.: #ea580c). Se vazio, usa laranja padrão. */
  login_primary_color?: string;
  /** Cor do botão Entrar no login (hex, ex.: #d97706). Se vazio, usa gradiente laranja padrão. */
  login_button_color?: string;
  /** Cor principal do portal do aluno - tela inicial (hex, ex.: #1e3a8a). Se vazio, usa azul padrão. */
  portal_aluno_primary_color?: string;
  /** Modelos de contrato por modalidade (cláusulas editáveis). No Supabase é JSONB. */
  contract_templates?: Record<string, { modality: string; clauses: Array<{ id: string; title: string; body: string }> }>;
  /** Validade da carteirinha de estudante em meses (a partir da data de emissão). Ex.: 12 = 1 ano. Default 12. */
  carteirinha_validity_months?: number;
  
  // ===== CRITÉRIOS DE APROVAÇÃO =====
  /** Média mínima para aprovação (padrão: 7.0). */
  min_average_approval?: number;
  /** Frequência mínima para aprovação em % (padrão: 75.0). */
  min_frequency_approval?: number;
  /** Média mínima para recuperação - abaixo disso é reprovado (padrão: 4.0). */
  recovery_min_average?: number;
  /** Média máxima para recuperação - acima disso é aprovado (padrão: 6.9). */
  recovery_max_average?: number;
  
  // ===== OPÇÕES DE TURMAS =====
  /** Turnos disponíveis para turmas (ex.: ["manha", "tarde", "noite"]). */
  turma_shifts?: Array<{ value: string; label: string }>;
  /** Status disponíveis para turmas (ex.: ["ativa", "inativa", "concluida"]). */
  turma_statuses?: Array<{ value: string; label: string }>;
  /** Canais de contato (Fale Conosco) para o portal do aluno. */
  contact_channels?: ContactChannelConfig[];
  /** Paths do menu do portal do aluno que estão habilitados (ex: ['/aluno', '/aluno/materiais']). Se vazio ou undefined, todos são exibidos. */
  portal_aluno_menu_enabled?: string[];
  /** Templates de mensagem WhatsApp para cobrança, lembretes, etc. Placeholders: {{nome}}, {{valor}}, {{curso}}, etc. */
  whatsapp_templates?: WhatsAppTemplate[];
  /** Modalidades de matrícula com nome e cor (JSON no Supabase). */
  enrollment_program_types?: EnrollmentProgramTypeConfig[];
  /** Formato de realização da matrícula com nome e cor (Presencial/Online/Híbrido etc.). */
  enrollment_attendance_types?: EnrollmentProgramTypeConfig[];
  /** Instituições certificadoras (Declaração de Matrícula - Pós). */
  certifying_institutions?: CertifyingInstitution[];
  /** Textos editáveis da Declaração de Matrícula - Pós. */
  declaracao_matricula_pos_template?: DeclaracaoMatriculaPosTemplateConfig;
  /** Templates editáveis por categoria de documento (exceto contrato, declaração e carteirinha). */
  document_category_templates?: Record<string, DocumentCategoryConfig>;
}

// Dados extras do aluno
export interface StudentExtraData {
  id: string;
  user_id: string;
  cpf?: string;
  rg?: string;
  birth_date?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  guardian_name?: string;
  guardian_cpf?: string;
  guardian_phone?: string;
  matricula?: string;
}

// Template de documento
export interface DocumentTemplate {
  id: string;
  name: string;
  type: DocumentType;
  content?: string;
  header_image?: string;
  footer_text?: string;
  is_active: boolean;
  created_at: string;
}

// Documento gerado (histórico)
export interface GeneratedDocument {
  id: string;
  student_id: string;
  template_type: DocumentType;
  document_data: Record<string, unknown>;
  generated_by: string;
  generated_at: string;
}

// =============================================
// DADOS PARA CADA TIPO DE DOCUMENTO
// =============================================

// Dados da Carteirinha
export interface CarteirinhaData {
  // Aluno
  student_id: string;
  student_name: string;
  student_photo?: string;
  matricula: string;
  
  // Acadêmico
  course_name: string;
  turma_name: string;
  
  // Escola
  school_name: string;
  school_logo?: string;
  
  // Datas
  issue_date: string;
  validity_date: string;
}

// Dados do Boletim
export interface BoletimData {
  // Aluno
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  matricula: string;
  
  // Acadêmico
  course_name: string;
  turma_name: string;
  period: string;
  
  // Disciplinas
  disciplinas: {
    id: string;
    name: string;
    teacher_name?: string;
    n1?: number;
    n2?: number;
    n3?: number;
    n4?: number;
    average: number;
    frequency: number;
    workload: number;
    status: 'aprovado' | 'reprovado' | 'recuperacao' | 'cursando';
  }[];
  
  // Totais
  general_average: number;
  general_frequency: number;
  total_workload: number;
  
  // Escola
  school_name: string;
  school_logo?: string;
  school_city?: string;
  school_state?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  
  // Critérios de aprovação (vindos das configurações)
  min_average_approval?: number;
  min_frequency_approval?: number;
  recovery_min_average?: number;
  recovery_max_average?: number;
  
  // Datas e local
  issue_date: string;
  issue_location?: string; // Cidade - UF
}

// Dados do Histórico Escolar
export interface HistoricoData {
  // Aluno
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  student_birth_date?: string;
  matricula: string;
  
  // Acadêmico
  course_name: string;
  course_duration?: string;
  
  // Disciplinas cursadas
  disciplinas: {
    name: string;
    workload: number;
    grade: number;
    frequency: number;
    status: 'aprovado' | 'reprovado' | 'cursando';
    period: string;
  }[];
  
  // Totais
  total_workload: number;
  average_grade: number;
  
  // Escola
  school_name: string;
  school_address?: string;
  school_cnpj?: string;
  school_logo?: string;
  director_name?: string;
  director_signature_url?: string;
  
  // Critérios de aprovação (vindos das configurações)
  min_average_approval?: number;
  min_frequency_approval?: number;
  recovery_min_average?: number;
  recovery_max_average?: number;
  
  // Datas e local
  issue_date: string;
  issue_location?: string; // Cidade - UF
}

// Dados da Declaração de Matrícula
export interface DeclaracaoData {
  // Aluno
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  matricula: string;
  
  // Acadêmico
  course_name: string;
  turma_name: string;
  shift?: string;
  period: string;
  
  // Escola
  school_name: string;
  school_cnpj?: string;
  school_address?: string;
  school_logo?: string;
  school_stamp_url?: string;
  director_name?: string;
  director_signature_url?: string;
  
  // Datas e local
  issue_date: string;
  issue_location?: string; // Cidade - UF
}

// Dados da Declaração de Matrícula - Pós
export interface DeclaracaoMatriculaPosData {
  student_id: string;
  student_name: string;
  institution: CertifyingInstitution;
  school_logo?: string;
  template: DeclaracaoMatriculaPosTemplateConfig;
  template_vars: Record<string, string>;
  director_name?: string;
  director_signature_url?: string;
  issue_location: string;
  issue_day: number;
  issue_month: string;
  issue_year: number;
  issue_date: string;
}

// Dados do Atestado de Frequência
export interface AtestadoFrequenciaData {
  // Aluno
  student_id: string;
  student_name: string;
  student_cpf?: string;
  matricula: string;
  
  // Acadêmico
  course_name: string;
  turma_name: string;
  period: string;
  frequency_percentage: number;
  total_classes: number;
  attended_classes: number;
  
  // Escola
  school_name: string;
  school_cnpj?: string;
  school_logo?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  
  // Datas e local
  issue_date: string;
  issue_location?: string; // Cidade - UF
}

// Cláusula editável do contrato (por modalidade)
export interface ContractClause {
  id: string;
  title: string;
  body: string;
}

// Modelo de contrato por modalidade (cláusulas editáveis)
export interface ContractTemplate {
  modality: string;
  /** Conteúdo customizado da seção "Informações gerais" (mantém tabela, substitui linhas padrão). */
  sectionInformacoesGerais?: string;
  /** Conteúdo customizado da seção "Contratado" (mantém tabela, substitui linhas padrão). */
  sectionContratado?: string;
  /** Conteúdo customizado da seção "Contratante" (mantém tabela, substitui linhas padrão). */
  sectionContratante?: string;
  clauses: ContractClause[];
}

// Dados do Contrato de Matrícula (preenchidos com placeholders)
export interface ContratoData {
  // Aluno (Contratante)
  student_id: string;
  student_name: string;
  student_email?: string;
  student_phone?: string;
  student_cpf?: string;
  student_rg?: string;
  student_address?: string;
  student_zip_code?: string;
  student_birth_date?: string;
  matricula?: string;
  // Responsável (se menor)
  guardian_name?: string;
  guardian_cpf?: string;
  guardian_phone?: string;
  // Acadêmico / Informações gerais
  course_name: string;
  /** Curso no contrato (campo da matrícula); placeholder {{MATRICULA_CURSO}}. */
  matricula_curso?: string;
  course_duration?: string;
  /** Número de semestres/períodos do curso. */
  numero_semestres?: number;
  /** Quantidade total de aulas/encontros do curso. */
  quantidade_aulas?: number;
  turma_name: string;
  shift?: string;
  modalidade: string;
  disciplina_names?: string; // Lista de disciplinas (texto)
  carga_horaria?: string;
  // Valores do curso (cadastrados no perfil do aluno)
  num_parcelas?: number | null;
  valor_sem_desconto?: number | null;
  valor_com_desconto?: number | null;
  valor_matricula?: number | null;
  valor_total_curso?: number | null;
  valor_total_curso_sem_desconto?: number | null;
  data_vencimento?: string | null;
  dia_vencimento_parcelas?: number | null;
  vendido_por?: string | null;
  // Escola (Contratado) — logo vem de Configurações da Escola (um lugar para todos os documentos)
  school_name: string;
  school_cnpj?: string;
  school_address?: string;
  school_phone?: string;
  school_logo?: string;
  director_name?: string;
  director_signature_url?: string;
  // Datas
  contract_date: string;
  start_date?: string;
  issue_date: string;
}

// Dados da Ficha de Matrícula (resumo completo)
export interface FichaMatriculaData {
  student_id: string;
  student_name: string;
  student_email?: string;
  student_phone?: string;
  student_cpf?: string;
  student_rg?: string;
  student_address?: string;
  student_zip_code?: string;
  student_birth_date?: string;
  photo_url?: string;
  matricula?: string;
  guardian_name?: string;
  guardian_cpf?: string;
  guardian_phone?: string;
  course_name: string;
  turma_name: string;
  shift?: string;
  modalidade?: string;
  disciplina_names?: string;
  num_parcelas?: number | null;
  valor_sem_desconto?: number | null;
  valor_com_desconto?: number | null;
  valor_total_curso?: number | null;
  data_vencimento?: string | null;
  vendido_por?: string | null;
  enrollment_date?: string;
  school_name: string;
  school_logo?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date: string;
}

// Dados do Termo de Quitação
export interface TermoQuitacaoData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  matricula?: string;
  course_name: string;
  turma_name: string;
  num_parcelas?: number | null;
  valor_total_pago?: number | null;
  data_ultima_parcela?: string;
  school_name: string;
  school_cnpj?: string;
  school_address?: string;
  school_logo?: string;
  director_name?: string;
  director_signature_url?: string;
  issue_date: string;
}

/** Campos editáveis antes de gerar o PDF (motivo, taxa, observações). */
export interface RequerimentoCancelamentoOverrides {
  motivo_cancelamento?: string;
  taxa_cancelamento?: string;
  observacoes?: string;
}

// Dados do Requerimento de Cancelamento
export interface RequerimentoCancelamentoData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  matricula?: string;
  enrollment_start_date?: string;
  course_name: string;
  /** Texto após "em" no curso (turma, modalidade ou cidade). */
  course_local?: string;
  motivo_cancelamento?: string;
  taxa_cancelamento?: string;
  observacoes: string;
  school_name: string;
  /** Cabeçalho com logo (variante TX Quitada). */
  school_logo?: string;
  school_cnpj?: string;
  school_address?: string;
  director_name?: string;
  director_signature_url?: string;
  issue_location: string;
  issue_day: number;
  issue_month: string;
  issue_year: number;
  issue_date: string;
}

/** Campos editáveis antes de gerar o Termo de Trancamento. */
export interface TermoTrancamentoOverrides {
  periodo_trancamento?: string;
  motivo_trancamento?: string;
}

// Dados do Termo de Trancamento Pedagógico
export interface TermoTrancamentoData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  course_name: string;
  turma_name: string;
  enrollment_start_date?: string;
  periodo_trancamento?: string;
  motivo_trancamento?: string;
  school_name: string;
  school_legal_name: string;
  school_cnpj?: string;
  school_logo?: string;
  /** Ex.: "rua Cel. Luís Americano, 315 – Vila Azevedo em São Paulo" */
  school_location_text: string;
  issue_location: string;
  issue_day: number;
  issue_month: string;
  issue_year: number;
  issue_date: string;
}

// Dados da Autorização de Imagem
export interface AutorizacaoImagemData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  student_birth_date?: string;
  guardian_name?: string;
  guardian_cpf?: string;
  course_name: string;
  school_name: string;
  school_cnpj?: string;
  school_logo?: string;
  issue_date: string;
}

// Dados da Declaração de Conclusão de Curso
export interface DeclaracaoConclusaoData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  student_rg?: string;
  student_birth_date?: string;
  matricula?: string;
  course_name: string;
  course_duration?: string;
  turma_name: string;
  start_date?: string;
  end_date?: string;
  total_workload: number;
  average_grade: number;
  school_name: string;
  school_cnpj?: string;
  school_address?: string;
  school_logo?: string;
  director_name?: string;
  director_signature_url?: string;
  issue_date: string;
  issue_location?: string;
}

// Dados do Certificado de Conclusão (frente e verso – modelo IFAL)
export interface CertificadoConclusaoData {
  student_name: string;
  course_name: string;
  period_start?: string;
  period_end?: string;
  period_month?: string;
  period_year?: string;
  total_hours: number | string;
  school_name: string;
  school_logo?: string;
  school_subtitle?: string;
  campus_location?: string;
  issue_city?: string;
  issue_date: string;
  instructor_name?: string;
  instructor_signature_url?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  director_name?: string;
  director_signature_url?: string;
  program_contents?: { content: string; workload: number }[];
  registration_city?: string;
  registration_date?: string;
}

// Dados da Lista de Chamada / Registro de Presença
export interface ListaChamadaData {
  turma_id?: string;
  turma_name: string;
  course_name: string;
  disciplina_name: string;
  professor_name: string;
  date: string;
  time_start: string;
  time_end: string;
  room_name?: string;
  lesson_subject?: string;
  students: {
    id: string;
    name: string;
    matricula?: string;
    status?: 'presente' | 'ausente' | 'justificado' | '';
  }[];
  total_students: number;
  school_name: string;
  school_logo?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date?: string;
}

// Dados do Plano de Estudos do Aluno
export interface PlanoEstudosData {
  student_id: string;
  student_name: string;
  student_cpf?: string;
  matricula?: string;
  course_name: string;
  turma_name: string;
  disciplinas: {
    id: string;
    name: string;
    workload: number;
    description?: string;
    teacher_name?: string;
    semester?: number;
    grade?: number;
    frequency?: number;
    status: 'pendente' | 'em_andamento' | 'concluida';
  }[];
  total_workload: number;
  completed_workload: number;
  observations?: string;
  school_name: string;
  school_logo?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date: string;
}

// Dados da Grade de Horários / Escala de Aulas
export interface GradeHorariosData {
  student_id?: string;
  student_name?: string;
  turma_id?: string;
  turma_name: string;
  course_name: string;
  turno: string;
  period_start: string;
  period_end: string;
  schedule: {
    day_of_week: string;
    time_start: string;
    time_end: string;
    disciplina_name: string;
    professor_name?: string;
    room_name?: string;
    color?: string;
  }[];
  observations?: string;
  school_name: string;
  school_logo?: string;
  issue_date?: string;
}

// Dados da Ficha Cadastral do Aluno
export interface FichaCadastralData {
  student_id: string;
  student_name: string;
  email?: string;
  phone?: string;
  mobile?: string;
  cpf?: string;
  rg?: string;
  rg_issuer?: string;
  birth_date?: string;
  gender?: string;
  nationality?: string;
  birth_place?: string;
  marital_status?: string;
  profession?: string;
  // Endereço
  address?: string;
  address_number?: string;
  address_complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  // Contato de emergência
  emergency_contact?: string;
  emergency_phone?: string;
  // Foto
  photo_url?: string;
  matricula?: string;
  enrollment_date?: string;
  status: string;
  // Responsável
  guardian_name?: string;
  guardian_cpf?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardian_relationship?: string;
  // Acadêmico
  course_name: string;
  turma_name: string;
  turno?: string;
  escolaridade?: string;
  // Saúde e observações
  health_info?: string;
  observations?: string;
  // Escola
  school_name: string;
  school_logo?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date: string;
}

// Dados da Grade do Curso (para PDF)
export interface GradeCursoData {
  course_id: string;
  course_name: string;
  course_duration?: string;
  course_description?: string;
  total_workload: number;
  total_disciplinas: number;
  duration?: string;
  modality?: string;
  disciplinas: {
    id: string;
    name: string;
    workload: number;
    description?: string;
    professor_name?: string;
    semester?: number;
  }[];
  requirements?: string;
  observations?: string;
  school_name: string;
  school_logo?: string;
  school_address?: string;
  school_phone?: string;
  school_email?: string;
  issue_date: string;
}

// Dados do Diário de Classe
export interface DiarioClasseData {
  turma_id: string;
  turma_name: string;
  course_name: string;
  year: number;
  semester: string;
  shift: string;
  start_date?: string;
  end_date?: string;
  // Aulas agrupadas por disciplina
  disciplinas: {
    id: string;
    name: string;
    teacher_name?: string;
    workload?: number;
    aulas: {
      id: string;
      date: string;
      time_start: string;
      time_end: string;
      title?: string;
      description?: string;
      modality: string;
      location?: string;
      online_link?: string;
      status: string;
    }[];
  }[];
  total_aulas: number;
  // Lista de alunos (página separada)
  students: {
    id: string;
    name: string;
    matricula?: string;
    email?: string;
    phone?: string;
    status?: string;
  }[];
  total_students: number;
  // Escola
  school_name: string;
  school_logo?: string;
  school_address?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date: string;
}

// Union type para todos os dados de documentos
export type DocumentData = 
  | CarteirinhaData 
  | BoletimData 
  | HistoricoData 
  | DeclaracaoData
  | DeclaracaoMatriculaPosData
  | AtestadoFrequenciaData
  | ContratoData
  | FichaMatriculaData
  | TermoQuitacaoData
  | RequerimentoCancelamentoData
  | TermoTrancamentoData
  | AutorizacaoImagemData
  | DeclaracaoConclusaoData
  | CertificadoConclusaoData
  | ListaChamadaData
  | PlanoEstudosData
  | GradeHorariosData
  | FichaCadastralData
  | GradeCursoData
  | DiarioClasseData;

// Labels dos tipos de documentos
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  carteirinha: 'Carteirinha de Estudante',
  contrato: 'Contrato de Matrícula',
  historico: 'Histórico Escolar',
  boletim: 'Boletim Escolar',
  declaracao: 'Declaração de Matrícula',
  declaracao_matricula_pos: 'Declaração de Matrícula - Pós',
  atestado: 'Atestado de Frequência',
  ficha_matricula: 'Ficha de Matrícula',
  termo_quitacao: 'Termo de Quitação',
  requerimento_cancelamento: 'Requerimento de Cancelamento',
  requerimento_cancelamento_tx_quitada: 'Requerimento de Cancelamento (taxa quitada)',
  termo_trancamento: 'Termo de Trancamento',
  termo_trancamento_ped_fin: 'Termo de Trancamento Ped. e Financeiro',
  autorizacao_imagem: 'Autorização de Imagem',
  declaracao_conclusao: 'Declaração de Conclusão',
  certificado_conclusao: 'Certificado de Conclusão',
  lista_chamada: 'Lista de Chamada',
  plano_estudos: 'Plano de Estudos',
  grade_horarios: 'Grade de Horários',
  ficha_cadastral: 'Ficha Cadastral',
  grade_curso: 'Grade do Curso',
  diario_classe: 'Diário de Classe'
};

// Ícones dos tipos de documentos
export const DOCUMENT_TYPE_ICONS: Record<DocumentType, string> = {
  carteirinha: '🪪',
  contrato: '📝',
  historico: '📜',
  boletim: '📊',
  declaracao: '📄',
  declaracao_matricula_pos: '🎓',
  atestado: '✅',
  ficha_matricula: '📋',
  termo_quitacao: '✔️',
  requerimento_cancelamento: '📑',
  requerimento_cancelamento_tx_quitada: '✅',
  termo_trancamento: '⏸️',
  termo_trancamento_ped_fin: '💰',
  autorizacao_imagem: '📸',
  declaracao_conclusao: '🎓',
  certificado_conclusao: '🏅',
  lista_chamada: '📝',
  plano_estudos: '📚',
  grade_horarios: '🗓️',
  ficha_cadastral: '👤',
  grade_curso: '📖',
  diario_classe: '📓'
};

// =============================================
// CATEGORIAS DE DOCUMENTOS (templates manuais / Word)
// =============================================

export type DocumentCategoryScope = 'student' | 'turma' | 'course';

export type DocumentTemplateSource = 'system' | 'word';

export interface DocumentManualField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number';
  required?: boolean;
  placeholder?: string;
}

export interface DocumentCategoryConfig {
  document_type: DocumentType;
  enabled: boolean;
  scope: DocumentCategoryScope;
  template_source: DocumentTemplateSource;
  title: string;
  intro_text: string;
  body_sections: string[];
  closing_text: string;
  manual_fields: DocumentManualField[];
  word_template_path?: string;
  word_template_name?: string;
  word_template_updated_at?: string;
  customized: boolean;
  updated_at?: string;
}

export interface GenericCategoryDocumentData {
  document_type: DocumentType;
  category_title: string;
  template_source: DocumentTemplateSource;
  intro_html: string;
  body_sections: string[];
  closing_html: string;
  student_name?: string;
  student_cpf?: string;
  student_rg?: string;
  matricula?: string;
  course_name?: string;
  turma_name?: string;
  school_name: string;
  school_cnpj?: string;
  school_address?: string;
  school_logo?: string;
  school_stamp_url?: string;
  director_name?: string;
  director_signature_url?: string;
  coordinator_name?: string;
  coordinator_signature_url?: string;
  issue_date: string;
  issue_location?: string;
}
