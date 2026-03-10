// Tipos para o módulo Secretaria
export interface CashMovement {
  id: string;
  date: number;
  description: string;
  type: 'entrada' | 'saida';
  category: string;
  amount: number;
  paymentMethod: 'dinheiro' | 'cartao_debito' | 'cartao_credito' | 'pix' | 'transferencia' | 'cheque' | string;
  userId: string;
  userName: string;
  clientName?: string;
  observations?: string;
  createdAt: number;
  isAppointment?: boolean; // True para consultas (movimentações virtuais)
  sessionId?: string;
}

export type CashTransferType = 'caixa_to_cofre' | 'cofre_to_caixa' | 'caixa_to_caixa';

export interface CashSession {
  id: string;
  openedAt: number;
  closedAt?: number;
  openingBalance: number;
  closingBalance?: number;
  totalEntries: number;
  totalExits: number;
  openedBy: string;
  closedBy?: string;
  observations?: string;
  createdAt: number;
}

export interface CashTransfer {
  id: string;
  transferType: CashTransferType;
  amount: number;
  sourceSessionId?: string;
  targetSessionId?: string;
  createdAt: number;
  createdBy: string;
  observations?: string;
  sourceSession?: CashSession;
  targetSession?: CashSession;
}

export interface Product {
  id: string;
  name: string;
  code?: string; // Código de barras ou código interno
  description?: string;
  price: number;
  category: string;
  stockQuantity: number; // Renomeado de stock para stockQuantity
  isActive: boolean;
  createdAt: number;
}

export interface AmbulatoryService {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration: number; // em minutos
  professionalRequired: boolean;
  isActive: boolean;
  createdAt: number;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  type: 'produto' | 'ambulatorio';
  items: SaleItem[]; // Para vendas de múltiplos produtos
  customerName?: string; // Para vendas diretas
  customerDocument?: string; // CPF/CNPJ para vendas diretas
  totalAmount: number;
  patientId?: string;
  patientName?: string;
  paymentMethod: 'dinheiro' | 'cartao' | 'pix';
  date: number; // timestamp da venda
  soldBy: string; // ID do usuário vendedor
  observations?: string;
  status: 'pendente' | 'pago' | 'cancelado' | 'estornado';
  refundedAt?: number; // timestamp do estorno
  refundedBy?: string; // ID do usuário que fez o estorno
  refundReason?: string; // Motivo do estorno
  createdAt: number;
}

export interface Patient {
  id: string;
  name: string;
  document: string; // CPF ou RG
  documentType: 'cpf' | 'rg';
  phone: string;
  email?: string;
  birthDate?: number;
  address?: string;
  observations?: string;
  isActive: boolean;
  createdAt: number;
}

export interface ProfessionalPrice {
  id: string;
  value: number;
  description: string;
}

export interface Professional {
  id: string;
  name: string;
  specialty: string;
  crmOrEquivalent?: string;
  isActive: boolean;
  prices?: ProfessionalPrice[];
}

export interface Package {
  id: string;
  name: string;
  description: string;
  price: number;
  sessions: number;
  category: string;
  stockQuantity: number;
  isActive: boolean;
  createdAt: number;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  professionalId?: string;
  professionalName?: string;
  packageId?: string;
  packageName?: string;
  serviceId?: string;
  serviceName?: string;
  roomId: string;
  roomName: string;
  date: number; // timestamp do início
  duration: number; // em minutos
  status: 'agendado' | 'confirmado' | 'atendido' | 'faltou' | 'cancelado';
  type: 'individual' | 'package'; // individual com profissional ou pacote
  selectedPrice?: {
    id: string;
    value: number;
    description: string;
  };
  paymentStatus: 'pending' | 'paid' | 'cancelled';
  paymentMethod?: 'dinheiro' | 'cartao_debito' | 'cartao_credito' | 'pix' | 'transferencia' | 'cheque';
  packageSessionsUsed?: number; // quantas sessões do pacote já foram usadas
  observations?: string;
  createdBy: string;
  createdAt: number;
}

// Tipos de filtros
export interface CashFilters {
  startDate?: number;
  endDate?: number;
  type?: 'entrada' | 'saida' | 'todos';
  category?: string;
  paymentMethod?: string;
}

export interface SalesFilters {
  startDate?: number;
  endDate?: number;
  type?: 'produto' | 'ambulatorio' | 'todos';
  paymentStatus?: string;
  patientName?: string;
}

export interface AppointmentFilters {
  startDate?: number;
  endDate?: number;
  status?: string;
  professionalId?: string;
  patientName?: string;
}

// Dashboard stats
export interface SecretariaStats {
  cash: {
    dailyBalance: number;
    dailyIncome: number;
    dailyExpense: number;
    monthlyBalance: number;
  };
  patients: {
    total: number;
    newThisWeek: number;
    newThisMonth: number;
  };
  appointments: {
    today: number;
    tomorrow: number;
    thisWeek: number;
    pending: number;
    // Valores monetários das consultas
    paidTodayValue: number;
    pendingValue: number;
  };
  sales: {
    dailyTotal: number;
    weeklyTotal: number;
    monthlyTotal: number;
  };
}

// Permissões específicas da Secretaria
export const SecretariaPermissions = {
  ACCESS: 'secretaria_access',
  CASHBOX: 'secretaria_cashbox',
  SALES: 'secretaria_sales',
  APPOINTMENTS: 'secretaria_appointments',
  PATIENTS: 'secretaria_patients',
  REPORTS: 'secretaria_reports',
} as const;

export type SecretariaPermission = typeof SecretariaPermissions[keyof typeof SecretariaPermissions];
