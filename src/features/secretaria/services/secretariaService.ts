/**
 * Módulo Secretaria - 100% Supabase (sem localStorage).
 * Todas as operações são assíncronas e leem/gravam no banco de dados real.
 */
import * as db from './secretariaSupabase';
import type {
  CashMovement,
  Product,
  AmbulatoryService,
  Sale,
  SaleItem,
  Patient,
  Professional,
  Appointment,
  Package,
  CashFilters,
  SalesFilters,
  AppointmentFilters,
  SecretariaStats,
} from '../types';

// Re-export para páginas que importam tipos
export type { CashMovement, Product, Patient, Professional, Package, Sale, SaleItem, Appointment, AmbulatoryService, CashFilters, SalesFilters, AppointmentFilters, SecretariaStats, CashSession, CashTransfer, CashTransferType };

// Caixa
export const cashService = {
  listMovements: db.listCashMovements,
  addMovement: db.addCashMovement,
  updateMovement: db.updateCashMovement,
  delete: db.deleteCashMovement,
  getStats: db.getCashStats,
  closeCashDay: db.closeCashDay,
};

// Sessões, Cofre e Transferências
export const cashSessionService = {
  getOpenSession: db.getOpenSession,
  getSessionById: db.getSessionById,
  openSession: db.openSession,
  closeSession: db.closeSession,
  listClosedSessions: db.listClosedSessions,
  getLastClosedSessionBalance: db.getLastClosedSessionBalance,
};
export const cashCofreService = {
  getBalance: db.getCofreBalance,
};
export const cashTransferService = {
  transferCaixaToCofre: db.transferCaixaToCofre,
  transferCofreToCaixa: db.transferCofreToCaixa,
  transferCaixaToCaixa: db.transferCaixaToCaixa,
  listTransfers: db.listTransfers,
};

// Categorias e formas de pagamento (para formulários e configurações)
export const getCashCategories = db.getCashCategories;
export const getPaymentMethods = db.getPaymentMethods;
export const createCashCategory = db.createCashCategory;
export const updateCashCategory = db.updateCashCategory;
export const deleteCashCategory = db.deleteCashCategory;
export const createPaymentMethod = db.createPaymentMethod;
export const updatePaymentMethod = db.updatePaymentMethod;
export const deletePaymentMethod = db.deletePaymentMethod;

// Configuração de horários para consultas
export const getScheduleConfig = db.getScheduleConfig;
export const upsertScheduleConfig = db.upsertScheduleConfig;
export const getDocumentSettings = db.getDocumentSettings;
export const upsertDocumentSettings = db.upsertDocumentSettings;
export type { ScheduleConfig, DocumentSettings } from './secretariaSupabase';

// Salas de atendimento (Configurações > Salas; agendamento de consultas)
export const getSecretariaRooms = db.listSecretariaRooms;
export const upsertSecretariaRoom = db.upsertSecretariaRoom;
export const deleteSecretariaRoom = db.deleteSecretariaRoom;
export type { SecretariaRoomItem } from './secretariaSupabase';

// Produtos
export const productService = {
  list: db.listProducts,
  create: db.createProduct,
  update: db.updateProduct,
  delete: db.deleteProduct,
  updateStock: db.updateProductStock,
};

// Serviços ambulatoriais
export const ambulatoryService = {
  list: db.listAmbulatoryServices,
  create: async (service: Omit<AmbulatoryService, 'id' | 'createdAt'>): Promise<AmbulatoryService | null> => {
    const { supabase } = await import('../../../lib/supabase');
    const row = {
      name: service.name,
      description: service.description,
      price: service.price,
      duration: service.duration,
      professional_required: service.professionalRequired,
      is_active: service.isActive,
      created_at: Date.now(),
    };
    const { data, error } = await supabase.from('secretaria_ambulatory_services').insert(row).select().single();
    if (error) return null;
    return data ? { ...service, id: data.id, createdAt: Number(data.created_at) } : null;
  },
};

// Vendas
export const salesService = {
  list: db.listSales,
  listProductSales: db.listProductSales,
  create: db.createSale,
  createProductSale: db.createProductSale,
  updateStatus: db.updateSaleStatus,
  refundSale: db.refundSale,
};

// Pacientes
export const patientService = {
  list: db.listPatients,
  create: db.createPatient,
  update: db.updatePatient,
  delete: db.deletePatient,
  getStats: db.getPatientStats,
};

// Profissionais
export const professionalService = {
  list: db.listProfessionals,
  create: db.createProfessional,
  update: db.updateProfessional,
  delete: db.deleteProfessional,
};

// Agendamentos
export const appointmentService = {
  list: db.listAppointments,
  create: db.createAppointment,
  updateStatus: db.updateAppointmentStatus,
  updatePaymentStatus: db.updateAppointmentPaymentStatus,
  checkRoomConflict: db.checkRoomConflict,
  getStats: db.getAppointmentStats,
  delete: db.deleteAppointment,
};

// Pacotes
export const packageService = {
  list: db.listPackages,
  create: db.createPackage,
  update: db.updatePackage,
  delete: db.deletePackage,
  findById: db.findPackageById,
  updateStock: db.updatePackageStock,
};

// Stats gerais (para Dashboard)
export async function getSecretariaStats(): Promise<SecretariaStats> {
  const [cash, patients, appointments, sales] = await Promise.all([
    db.getCashStats(),
    db.getPatientStats(),
    db.getAppointmentStats(),
    db.getSalesStats(),
  ]);
  return { cash, patients, appointments, sales };
}

// Não faz nada quando dados vêm do Supabase (evitar quebrar imports)
export function initializeSecretariaData(): void {
  // Dados vêm do banco; categorias e formas de pagamento já estão no SQL inicial
}
