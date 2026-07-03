import { useState, useEffect, useMemo } from 'react';
import type { CashMovement, CashFilters, CashSession } from '../types';
import { cashService, cashSessionService, cashCofreService, cashTransferService, salesService } from '../services/secretariaService';
import { getCashCategories, getPaymentMethods } from '../services/secretariaSupabase';
import {
  buildProductSalesLookup,
  resolveCashMovementDescription,
} from '../utils/cashMovementDescription';
import type { Sale } from '../types';
import { currentUserHasPermission, getCurrentUser, logAccess } from '../../../lib/storage';
import jsPDF from 'jspdf';

function slugPaymentMethod(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '_');
}

function formatPaymentMethodLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CashboxPage() {
  const [openSession, setOpenSession] = useState<CashSession | null>(null);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [filters, setFilters] = useState<CashFilters>({
    type: 'todos',
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showTransferToCofre, setShowTransferToCofre] = useState(false);
  const [showTransferFromCofre, setShowTransferFromCofre] = useState(false);
  const [showTransferFromCaixa, setShowTransferFromCaixa] = useState(false);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [lastSessionBalance, setLastSessionBalance] = useState(0);
  const [transferAmount, setTransferAmount] = useState(0);
  const [transferObs, setTransferObs] = useState('');
  const [cofreBalance, setCofreBalance] = useState(0);
  const [closedSessions, setClosedSessions] = useState<CashSession[]>([]);
  const [selectedSourceSessionId, setSelectedSourceSessionId] = useState<string>('');
  const [productSalesLookup, setProductSalesLookup] = useState<Map<string, Sale>>(new Map());
  const [newMovement, setNewMovement] = useState({
    description: '',
    type: 'entrada' as 'entrada' | 'saida',
    category: '',
    amount: 0,
    paymentMethod: 'dinheiro' as CashMovement['paymentMethod'],
    observations: '',
  });

  const loadOpenSession = async () => {
    const s = await cashSessionService.getOpenSession();
    setOpenSession(s);
    return s;
  };

  useEffect(() => {
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Controle de Caixa');
    (async () => {
      const s = await loadOpenSession();
      await loadCategories();
      await loadPaymentMethods();
      await loadCofreBalance();
      await loadMovements(s?.id);
      if (s) await loadClosedSessions();
    })();
    // Atualizar movimentações a cada 10 segundos para pegar vendas recentes
    const interval = setInterval(async () => {
      const s = await loadOpenSession();
      await loadMovements(s?.id);
    }, 10000);
    return () => clearInterval(interval);
  }, [filters]);

  const loadCategories = async () => {
    try {
      const fromApi = await getCashCategories();
      setCategories((fromApi || []).map((c: { id: string; name: string; type: string }) => ({ id: c.id, name: c.name, type: c.type || 'ambos' })));
    } catch (e) {
      console.warn('[Caixa] Erro ao carregar categorias:', e);
      setCategories([]);
    }
  };

  const loadPaymentMethods = async () => {
    try {
      const fromApi = await getPaymentMethods();
      setPaymentMethods((fromApi || []).map((p: { id: string; name: string; label?: string }) => ({
        id: p.id,
        name: p.name,
        label: p.label || p.name,
      })));
    } catch (e) {
      console.warn('[Caixa] Erro ao carregar formas de pagamento:', e);
      setPaymentMethods([]);
    }
  };

  const loadMovements = async (sessionId?: string) => {
    const [sales] = await Promise.all([
      salesService.listProductSales(),
    ]);
    setProductSalesLookup(buildProductSalesLookup(sales));

    if (sessionId) {
      // Caixa aberto: buscar movimentações vinculadas à sessão (backend já inclui e vincula órfãs)
      const bySession = await cashService.listMovements({ ...filters, sessionId });
      setMovements(bySession.sort((a, b) => b.date - a.date));
    } else {
      const movementsData = await cashService.listMovements(filters);
      setMovements(movementsData.sort((a, b) => b.date - a.date));
    }
  };

  const movementDescription = (movement: CashMovement) =>
    resolveCashMovementDescription(movement, productSalesLookup);

  const handleAddMovement = async () => {
    if (!openSession) {
      alert('Abra o caixa do dia antes de lançar movimentações.');
      return;
    }
    const u = getCurrentUser();
    const currentUser = {
      id: u?.id ?? 'secretaria',
      name: u?.name ?? 'Secretária',
      role: u?.role ?? 'secretaria',
    };
    try {
      await cashService.addMovement({
        ...newMovement,
        date: Date.now(),
        userId: currentUser.id,
        userName: currentUser.name,
        sessionId: openSession.id,
      });
      logAccess(currentUser.id, currentUser.name, currentUser.role, 'Criação', `Movimentação: ${newMovement.type.toUpperCase()} - ${newMovement.description} - R$ ${newMovement.amount.toFixed(2)}`);
      setNewMovement({
        description: '',
        type: 'entrada',
        category: '',
        amount: 0,
        paymentMethod: 'dinheiro',
        observations: '',
      });
      setShowAddModal(false);
      await loadMovements(openSession.id);
    } catch (err) {
      console.error('Erro ao adicionar movimentação:', err);
      alert('Erro ao salvar movimentação. Tente novamente.');
    }
  };

  const handleCloseCashDay = async () => {
    if (!openSession) return;
    const userName = getCurrentUser()?.name ?? 'Sistema';
    if (!confirm('Deseja fechar o caixa do dia? Esta ação gerará um relatório.')) return;
    try {
      const result = await cashService.closeCashDay(userName);
      alert(`Caixa fechado!\nEntradas: R$ ${result.summary.totalEntries.toFixed(2)}\nSaídas: R$ ${result.summary.totalExits.toFixed(2)}\nSaldo: R$ ${result.summary.balance.toFixed(2)}`);
      await loadOpenSession();
      await loadMovements(undefined);
    } catch (e) {
      console.error(e);
      alert('Erro ao fechar caixa. Tente novamente.');
    }
  };

  const handleOpenCash = async () => {
    const userName = getCurrentUser()?.name ?? 'Sistema';
    try {
      const lastBalance = await cashSessionService.getLastClosedSessionBalance();
      const s = await cashSessionService.openSession(lastBalance, userName);
      if (!s) {
        alert('Já existe um caixa aberto ou não foi possível abrir.');
        return;
      }
      setOpenSession(s);
      setShowOpenModal(false);
      setOpeningBalance(0);
      await loadMovements(s.id);
    } catch (e) {
      console.error(e);
      alert('Erro ao abrir caixa. Tente novamente.');
    }
  };

  const handleTransferToCofre = async () => {
    if (!openSession || transferAmount <= 0) return;
    const userName = getCurrentUser()?.name ?? 'Sistema';
    try {
      const t = await cashTransferService.transferCaixaToCofre(openSession.id, transferAmount, userName, transferObs || undefined);
      if (!t) {
        alert('Saldo do caixa insuficiente ou valor inválido.');
        return;
      }
      setShowTransferToCofre(false);
      setTransferAmount(0);
      setTransferObs('');
      await Promise.all([loadOpenSession(), loadMovements(openSession.id), loadCofreBalance()]);
    } catch (e) {
      console.error(e);
      alert('Erro na transferência. Tente novamente.');
    }
  };

  const handleTransferFromCofre = async () => {
    if (!openSession || transferAmount <= 0) return;
    const userName = getCurrentUser()?.name ?? 'Sistema';
    try {
      const t = await cashTransferService.transferCofreToCaixa(openSession.id, transferAmount, userName, transferObs || undefined);
      if (!t) {
        alert('Saldo do cofre insuficiente ou valor inválido.');
        return;
      }
      setShowTransferFromCofre(false);
      setTransferAmount(0);
      setTransferObs('');
      await Promise.all([loadOpenSession(), loadMovements(openSession.id), loadCofreBalance()]);
    } catch (e) {
      console.error(e);
      alert('Erro na transferência. Tente novamente.');
    }
  };

  const handleTransferFromCaixa = async () => {
    if (!openSession || !selectedSourceSessionId || transferAmount <= 0) return;
    const userName = getCurrentUser()?.name ?? 'Sistema';
    try {
      const t = await cashTransferService.transferCaixaToCaixa(selectedSourceSessionId, openSession.id, transferAmount, userName, transferObs || undefined);
      if (!t) {
        alert('Saldo da sessão de origem insuficiente ou sessão inválida.');
        return;
      }
      setShowTransferFromCaixa(false);
      setTransferAmount(0);
      setTransferObs('');
      setSelectedSourceSessionId('');
      await Promise.all([loadOpenSession(), loadMovements(openSession.id), loadClosedSessions()]);
    } catch (e) {
      console.error(e);
      alert('Erro na transferência. Tente novamente.');
    }
  };

  const loadCofreBalance = async () => {
    const b = await cashCofreService.getBalance();
    setCofreBalance(b);
  };

  const loadClosedSessions = async () => {
    const list = await cashSessionService.listClosedSessions();
    setClosedSessions(list);
  };

  const handleDeleteMovement = async (id: string, description: string, amount: number) => {
    if (!confirm(`Tem certeza que deseja excluir a movimentação "${description}" de R$ ${amount.toFixed(2)}? Esta ação não pode ser desfeita.`)) {
      return;
    }
    try {
      await cashService.delete(id);
      await loadMovements(openSession?.id);
      alert('Movimentação excluída com sucesso!');
    } catch (error) {
      alert(`Erro ao excluir movimentação: ${error}`);
    }
  };

  const generateCashReport = () => {
    try {
      const doc = new jsPDF();
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{"name": "Sistema"}');
      const pageWidth = doc.internal.pageSize.width;
      const margin = 14;
      let y = 28;

      // Resumo para o relatório
      const stats = movements.reduce(
        (acc, movement) => {
          if (movement.type === 'entrada') acc.totalIncome += movement.amount;
          else acc.totalExpense += movement.amount;
          return acc;
        },
        { totalIncome: 0, totalExpense: 0 }
      );
      const balance = stats.totalIncome - stats.totalExpense;

      // Resumo por categoria
      const byCategory: Record<string, { entrada: number; saida: number }> = {};
      movements.forEach(m => {
        const cat = m.category || 'Sem categoria';
        if (!byCategory[cat]) byCategory[cat] = { entrada: 0, saida: 0 };
        if (m.type === 'entrada') byCategory[cat].entrada += m.amount;
        else byCategory[cat].saida += m.amount;
      });

      // Resumo por forma de pagamento
      const byPaymentMethod: Record<string, number> = {};
      movements.filter(m => m.type === 'entrada').forEach(m => {
        const pm = m.paymentMethod || 'Não informado';
        byPaymentMethod[pm] = (byPaymentMethod[pm] || 0) + m.amount;
      });

      const reportDate = new Date().toLocaleString('pt-BR');

      // ----- Cabeçalho moderno -----
      doc.setFillColor(30, 64, 175); // Azul escuro
      doc.rect(0, 0, pageWidth, 38, 'F');
      // Faixa decorativa
      doc.setFillColor(59, 130, 246); // Azul mais claro
      doc.rect(0, 38, pageWidth, 4, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('Relatório de Caixa', pageWidth / 2, 18, { align: 'center' });
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('Controle Financeiro - Secretaria', pageWidth / 2, 28, { align: 'center' });
      doc.setFontSize(8);
      doc.text(`Gerado em: ${reportDate}`, margin + 2, 35);
      doc.text(`Responsável: ${currentUser.name || 'Sistema'}`, pageWidth - margin - 2, 35, { align: 'right' });

      y = 52;
      doc.setTextColor(0, 0, 0);

      // ----- Resumo financeiro principal (cards) -----
      const cardWidth = (pageWidth - 2 * margin - 12) / 3;
      const cardHeight = 32;
      
      // Card Entradas
      doc.setFillColor(220, 252, 231); // verde claro
      doc.roundedRect(margin, y, cardWidth, cardHeight, 3, 3, 'F');
      doc.setDrawColor(34, 197, 94);
      doc.roundedRect(margin, y, cardWidth, cardHeight, 3, 3, 'S');
      doc.setFontSize(8);
      doc.setTextColor(22, 101, 52);
      doc.text('ENTRADAS', margin + cardWidth / 2, y + 10, { align: 'center' });
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 163, 74);
      doc.text(`R$ ${stats.totalIncome.toFixed(2)}`, margin + cardWidth / 2, y + 24, { align: 'center' });
      
      // Card Saídas
      doc.setFillColor(254, 226, 226); // vermelho claro
      doc.roundedRect(margin + cardWidth + 6, y, cardWidth, cardHeight, 3, 3, 'F');
      doc.setDrawColor(239, 68, 68);
      doc.roundedRect(margin + cardWidth + 6, y, cardWidth, cardHeight, 3, 3, 'S');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(153, 27, 27);
      doc.text('SAÍDAS', margin + cardWidth + 6 + cardWidth / 2, y + 10, { align: 'center' });
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(220, 38, 38);
      doc.text(`R$ ${stats.totalExpense.toFixed(2)}`, margin + cardWidth + 6 + cardWidth / 2, y + 24, { align: 'center' });
      
      // Card Saldo
      const saldoColor = balance >= 0 ? [220, 252, 231] : [254, 226, 226];
      const saldoBorder = balance >= 0 ? [34, 197, 94] : [239, 68, 68];
      const saldoText = balance >= 0 ? [22, 163, 74] : [220, 38, 38];
      doc.setFillColor(saldoColor[0], saldoColor[1], saldoColor[2]);
      doc.roundedRect(margin + 2 * cardWidth + 12, y, cardWidth, cardHeight, 3, 3, 'F');
      doc.setDrawColor(saldoBorder[0], saldoBorder[1], saldoBorder[2]);
      doc.roundedRect(margin + 2 * cardWidth + 12, y, cardWidth, cardHeight, 3, 3, 'S');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 64, 175);
      doc.text('SALDO', margin + 2 * cardWidth + 12 + cardWidth / 2, y + 10, { align: 'center' });
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(saldoText[0], saldoText[1], saldoText[2]);
      doc.text(`R$ ${balance.toFixed(2)}`, margin + 2 * cardWidth + 12 + cardWidth / 2, y + 24, { align: 'center' });
      
      y += cardHeight + 10;

      // ----- Filtros aplicados (compacto) -----
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(margin, y, pageWidth - 2 * margin, 18, 2, 2, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text('Filtros:', margin + 4, y + 11);
      doc.setFont('helvetica', 'normal');
      const filterParts = [];
      filterParts.push(filters.type && filters.type !== 'todos' ? `Tipo: ${filters.type === 'entrada' ? 'Entradas' : 'Saídas'}` : 'Tipo: Todos');
      if (filters.startDate) filterParts.push(`De: ${new Date(filters.startDate).toLocaleDateString('pt-BR')}`);
      if (filters.endDate) filterParts.push(`Até: ${new Date(filters.endDate).toLocaleDateString('pt-BR')}`);
      if (filters.category) filterParts.push(`Categoria: ${filters.category}`);
      if (filters.paymentMethod) filterParts.push(`Forma pgto: ${formatPaymentMethodLabel(filters.paymentMethod)}`);
      doc.setTextColor(100, 116, 139);
      doc.text(filterParts.join('  |  '), margin + 26, y + 11);
      y += 24;

      // ----- Resumo por Categoria -----
      const categoryEntries = Object.entries(byCategory);
      if (categoryEntries.length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 64, 175);
        doc.text('Resumo por Categoria', margin, y);
        y += 8;
        
        const catColWidth = (pageWidth - 2 * margin) / categoryEntries.length;
        categoryEntries.forEach(([cat, vals], idx) => {
          const x = margin + idx * catColWidth;
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(x + 1, y, catColWidth - 2, 20, 2, 2, 'F');
          doc.setFontSize(7);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(51, 65, 85);
          const catName = cat.length > 12 ? cat.substring(0, 10) + '..' : cat;
          doc.text(catName, x + catColWidth / 2, y + 7, { align: 'center' });
          doc.setFontSize(8);
          doc.setFont('helvetica', 'normal');
          if (vals.entrada > 0) {
            doc.setTextColor(22, 163, 74);
            doc.text(`+${vals.entrada.toFixed(0)}`, x + catColWidth / 2, y + 14, { align: 'center' });
          }
          if (vals.saida > 0) {
            doc.setTextColor(220, 38, 38);
            doc.text(`-${vals.saida.toFixed(0)}`, x + catColWidth / 2, y + (vals.entrada > 0 ? 18 : 14), { align: 'center' });
          }
        });
        y += 26;
      }

      // ----- Resumo por Forma de Pagamento -----
      const pmEntries = Object.entries(byPaymentMethod);
      if (pmEntries.length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 64, 175);
        doc.text('Entradas por Forma de Pagamento', margin, y);
        y += 8;
        
        pmEntries.forEach(([pm, val]) => {
          doc.setFillColor(249, 250, 251);
          doc.roundedRect(margin, y, pageWidth - 2 * margin, 10, 1, 1, 'F');
          doc.setFontSize(8);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(71, 85, 105);
          doc.text(pm, margin + 4, y + 7);
          doc.setTextColor(22, 163, 74);
          doc.setFont('helvetica', 'bold');
          doc.text(`R$ ${val.toFixed(2)}`, pageWidth - margin - 4, y + 7, { align: 'right' });
          y += 11;
        });
        y += 4;
      }

      // ----- Tabela de movimentações -----
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 64, 175);
      doc.text(`Movimentações (${movements.length} registro${movements.length !== 1 ? 's' : ''})`, margin, y);
      y += 10;

      const colW = { data: 28, desc: 62, cat: 30, valor: 28, tipo: 22 };
      const tableWidth = pageWidth - 2 * margin;
      const headerRowHeight = 10;

      // Cabeçalho da tabela
      doc.setFillColor(30, 64, 175);
      doc.roundedRect(margin, y, tableWidth, headerRowHeight, 1, 1, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      const headerTextY = y + 7;
      doc.text('Data/Hora', margin + 3, headerTextY);
      doc.text('Descrição', margin + colW.data + 3, headerTextY);
      doc.text('Categoria', margin + colW.data + colW.desc + 3, headerTextY);
      doc.text('Valor', margin + colW.data + colW.desc + colW.cat + 3, headerTextY);
      doc.text('Tipo', margin + tableWidth - colW.tipo + 2, headerTextY);
      y += headerRowHeight + 1;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(0, 0, 0);

      movements.forEach((movement, index) => {
        if (y > 272) {
          doc.addPage();
          y = 20;
          // Repetir cabeçalho
          doc.setFillColor(30, 64, 175);
          doc.roundedRect(margin, y, tableWidth, headerRowHeight, 1, 1, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(8);
          doc.setFont('helvetica', 'bold');
          doc.text('Data/Hora', margin + 3, y + 7);
          doc.text('Descrição', margin + colW.data + 3, y + 7);
          doc.text('Categoria', margin + colW.data + colW.desc + 3, y + 7);
          doc.text('Valor', margin + colW.data + colW.desc + colW.cat + 3, y + 7);
          doc.text('Tipo', margin + tableWidth - colW.tipo + 2, y + 7);
          y += headerRowHeight + 1;
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
        }
        
        // Linha zebrada
        if (index % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y - 1, tableWidth, 9, 'F');
        }

        const dateStr = new Date(movement.date).toLocaleDateString('pt-BR') + ' ' +
          new Date(movement.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        doc.setTextColor(71, 85, 105);
        doc.text(dateStr, margin + 3, y + 5);
        doc.setTextColor(15, 23, 42);
        const descRaw = movementDescription(movement);
        const desc = descRaw.length > 32 ? descRaw.substring(0, 29) + '...' : descRaw;
        doc.text(desc, margin + colW.data + 3, y + 5);
        doc.setTextColor(100, 116, 139);
        const cat = (movement.category || '').length > 14 ? (movement.category || '').substring(0, 11) + '..' : (movement.category || '');
        doc.text(cat, margin + colW.data + colW.desc + 3, y + 5);
        
        // Valor com cor
        if (movement.type === 'entrada') {
          doc.setTextColor(22, 163, 74);
          doc.text(`+R$ ${movement.amount.toFixed(2)}`, margin + colW.data + colW.desc + colW.cat + 3, y + 5);
        } else {
          doc.setTextColor(220, 38, 38);
          doc.text(`-R$ ${movement.amount.toFixed(2)}`, margin + colW.data + colW.desc + colW.cat + 3, y + 5);
        }
        
        // Badge de tipo
        if (movement.type === 'entrada') {
          doc.setFillColor(220, 252, 231);
          doc.roundedRect(margin + tableWidth - colW.tipo, y - 1, colW.tipo - 2, 8, 2, 2, 'F');
          doc.setTextColor(22, 101, 52);
        } else {
          doc.setFillColor(254, 226, 226);
          doc.roundedRect(margin + tableWidth - colW.tipo, y - 1, colW.tipo - 2, 8, 2, 2, 'F');
          doc.setTextColor(153, 27, 27);
        }
        doc.setFontSize(7);
        doc.text(movement.type === 'entrada' ? 'Entrada' : 'Saída', margin + tableWidth - colW.tipo + 2, y + 5);
        doc.setFontSize(8);
        
        y += 9;
      });

      // Rodapé
      y = Math.max(y + 10, 280);
      if (y > 285) {
        doc.addPage();
        y = 20;
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('Portal SOL Alunos - Relatório de Caixa', margin, y);
      doc.text(`Documento gerado em ${reportDate}`, pageWidth - margin, y, { align: 'right' });

      const fileName = `relatorio-caixa-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      alert('Relatório gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      alert('Erro ao gerar relatório. Tente novamente.');
    }
  };

  const canDeleteMovements = currentUserHasPermission('delete_movements');

  const paymentMethodFilterOptions = useMemo(() => {
    const seen = new Set<string>();
    const opts: { value: string; label: string }[] = [];
    const add = (value: string, label?: string) => {
      const v = slugPaymentMethod(value);
      if (!v || seen.has(v)) return;
      seen.add(v);
      opts.push({ value: v, label: label || formatPaymentMethodLabel(v) });
    };
    for (const p of paymentMethods) {
      add(p.name, p.label || p.name);
    }
    for (const m of movements) {
      add(m.paymentMethod);
    }
    return opts.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }, [paymentMethods, movements]);

  const stats = movements.reduce(
    (acc, movement) => {
      if (movement.type === 'entrada') {
        acc.totalIncome += movement.amount;
      } else {
        acc.totalExpense += movement.amount;
      }
      return acc;
    },
    { totalIncome: 0, totalExpense: 0 }
  );

  // Saldo = saldo inicial (ao abrir o caixa) + entradas - saídas
  const balance = (openSession?.openingBalance ?? 0) + stats.totalIncome - stats.totalExpense;

  const availableCategories = categories.filter(cat => 
    newMovement.type === 'entrada' 
      ? cat.type === 'entrada' || cat.type === 'ambos'
      : cat.type === 'saida' || cat.type === 'ambos'
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header: estado do caixa */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              💰 Controle de Caixa
            </h1>
            {openSession ? (
              <p className="text-sm sm:text-base text-green-700">
                Caixa aberto desde {new Date(openSession.openedAt).toLocaleString('pt-BR')} — Saldo inicial: R$ {openSession.openingBalance.toFixed(2)}
              </p>
            ) : (
              <p className="text-sm sm:text-base text-amber-700">
                Caixa fechado. Abra o caixa do dia para lançar movimentações.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            {!openSession ? (
              <button
                onClick={async () => {
                  const lb = await cashSessionService.getLastClosedSessionBalance();
                  setLastSessionBalance(lb);
                  setShowOpenModal(true);
                }}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                📂 Abrir caixa do dia
              </button>
            ) : (
              <>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  ➕ Novo Lançamento
                </button>
                <button
                  onClick={() => { setTransferAmount(0); setTransferObs(''); setShowTransferToCofre(true); }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
                >
                  📤 Transferir para Cofre
                </button>
                <button
                  onClick={() => { setTransferAmount(0); setTransferObs(''); loadCofreBalance(); setShowTransferFromCofre(true); }}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  📥 Transferir do Cofre
                </button>
                <button
                  onClick={() => { setTransferAmount(0); setTransferObs(''); setSelectedSourceSessionId(''); loadClosedSessions(); setShowTransferFromCaixa(true); }}
                  className="px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm"
                >
                  🔄 Transferir de outro Caixa
                </button>
                <button
                  onClick={generateCashReport}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  📄 Gerar Relatório
                </button>
                <button
                  onClick={handleCloseCashDay}
                  className="px-4 py-2 btn-primary-dynamic rounded-lg transition-colors text-sm"
                >
                  📊 Fechar caixa do dia
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Resumo (respeita filtros: período, tipo, categoria) */}
      {(filters.type && filters.type !== 'todos') || filters.startDate || filters.endDate || filters.category || filters.paymentMethod ? (
        <p className="text-sm text-gray-600">
          Resumo conforme filtros aplicados (período, tipo, categoria e forma de pagamento). Para ver todos os registros, limpe os filtros.
        </p>
      ) : null}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 sm:p-3 rounded-lg bg-green-50">
              <span className="text-xl sm:text-2xl">📈</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">Total Entradas</p>
              <p className="text-lg sm:text-2xl font-bold text-green-600">
                R$ {stats.totalIncome.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className="p-2 sm:p-3 rounded-lg bg-red-50">
              <span className="text-xl sm:text-2xl">📉</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">Total Saídas</p>
              <p className="text-lg sm:text-2xl font-bold text-red-600">
                R$ {stats.totalExpense.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
          <div className="flex items-center">
            <div className={`p-2 sm:p-3 rounded-lg ${balance >= 0 ? 'bg-blue-50' : 'bg-yellow-50'}`}>
              <span className="text-xl sm:text-2xl">{balance >= 0 ? '💰' : '⚠️'}</span>
            </div>
            <div className="ml-3 sm:ml-4">
              <p className="text-xs sm:text-sm font-medium text-gray-500">
                Saldo {openSession ? '(inicial + entradas − saídas)' : ''}
              </p>
              <p className={`text-lg sm:text-2xl font-bold ${balance >= 0 ? 'text-blue-600' : 'text-yellow-600'}`}>
                R$ {balance.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">Filtros</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo
            </label>
            <select
              value={filters.type || 'todos'}
              onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            >
              <option value="todos">Todos</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saídas</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data Início
            </label>
            <input
              type="date"
              value={filters.startDate ? (() => { const d = new Date(filters.startDate); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() : ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                startDate: e.target.value ? new Date(e.target.value + 'T00:00:00').getTime() : undefined 
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
              title="Deixe em branco para ver todos os registros"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data Fim
            </label>
            <input
              type="date"
              value={filters.endDate ? (() => { const d = new Date(filters.endDate); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() : ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                endDate: e.target.value ? new Date(e.target.value + 'T23:59:59').getTime() : undefined 
              })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
              title="Deixe em branco para ver todos os registros"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categoria
            </label>
            <select
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            >
              <option value="">Todas</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Forma Pgto
            </label>
            <select
              value={filters.paymentMethod || ''}
              onChange={(e) =>
                setFilters({ ...filters, paymentMethod: e.target.value || undefined })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            >
              <option value="">Todas</option>
              {paymentMethodFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <button
            type="button"
            onClick={() =>
              setFilters({
                type: 'todos',
                startDate: undefined,
                endDate: undefined,
                category: undefined,
                paymentMethod: undefined,
              })
            }
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
          >
            Limpar filtros
          </button>
        </div>
      </div>

      {/* Tabela de Movimentações */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
          <h2 className="text-base sm:text-lg font-semibold text-gray-900">
            Movimentações ({movements.length})
          </h2>
        </div>
        
        {/* Desktop Table - Hidden on mobile */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data/Hora
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Descrição
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Categoria
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Valor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Forma Pgto
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                {canDeleteMovements && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {movements.map((movement) => (
                <tr key={movement.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(movement.date).toLocaleString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {movementDescription(movement)}
                    {movement.observations && (
                      <div className="text-xs text-gray-500 mt-1">
                        {movement.observations}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      movement.type === 'entrada' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {movement.type === 'entrada' ? '📈 Entrada' : '📉 Saída'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {movement.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <span className={movement.type === 'entrada' ? 'text-green-600' : 'text-red-600'}>
                      {movement.type === 'entrada' ? '+' : '-'}R$ {movement.amount.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {movement.paymentMethod.replace('_', ' ')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {movement.userName}
                  </td>
                  {canDeleteMovements && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {(movement.category === 'Consultas' || movement.category === 'Venda de produtos' || movement.category === 'Mensalidades') ? (
                        <span className="text-gray-400 text-xs" title="Gerada automaticamente pelo sistema">Via Sistema</span>
                      ) : (
                        <button
                          onClick={() => handleDeleteMovement(movement.id, movementDescription(movement), movement.amount)}
                          className="text-red-600 hover:text-red-900"
                          title="Excluir movimentação"
                        >
                          🗑️ Excluir
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards - Hidden on desktop */}
        <div className="md:hidden divide-y divide-gray-200">
          {movements.map((movement) => (
            <div key={movement.id} className="p-4 hover:bg-gray-50">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-gray-900">
                    {movementDescription(movement)}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(movement.date).toLocaleString('pt-BR')}
                  </p>
                  {movement.observations && (
                    <p className="text-xs text-gray-500 mt-1">
                      {movement.observations}
                    </p>
                  )}
                </div>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  movement.type === 'entrada' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {movement.type === 'entrada' ? '📈' : '📉'}
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">Categoria:</span>
                  <span className="text-sm text-gray-900">{movement.category}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">Valor:</span>
                  <span className={`text-sm font-medium ${movement.type === 'entrada' ? 'text-green-600' : 'text-red-600'}`}>
                    {movement.type === 'entrada' ? '+' : '-'}R$ {movement.amount.toFixed(2)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">Forma Pgto:</span>
                  <span className="text-sm text-gray-900">{movement.paymentMethod.replace('_', ' ')}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">Usuário:</span>
                  <span className="text-sm text-gray-900">{movement.userName}</span>
                </div>
                
                {canDeleteMovements && (
                  <div className="flex justify-end pt-2">
                    {(movement.category === 'Consultas' || movement.category === 'Venda de produtos' || movement.category === 'Mensalidades') ? (
                      <span className="text-gray-400 text-xs">Via Sistema</span>
                    ) : (
                      <button
                        onClick={() => handleDeleteMovement(movement.id, movementDescription(movement), movement.amount)}
                        className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {movements.length === 0 && (
          <div className="text-center py-12">
            <span className="text-4xl mb-4 block">💰</span>
            <p className="text-gray-500">Nenhuma movimentação encontrada</p>
          </div>
        )}
      </div>

      {/* Modal Adicionar Movimentação */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
              Novo Lançamento
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Descrição *
                </label>
                <input
                  type="text"
                  value={newMovement.description}
                  onChange={(e) => setNewMovement({ ...newMovement, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="Ex: Venda de medicamento"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo *
                </label>
                <select
                  value={newMovement.type}
                  onChange={(e) => setNewMovement({ ...newMovement, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                >
                  <option value="entrada">Entrada</option>
                  <option value="saida">Saída</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Categoria *
                </label>
                <select
                  value={newMovement.category}
                  onChange={(e) => setNewMovement({ ...newMovement, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                >
                  <option value="">Selecione...</option>
                  {availableCategories.map(cat => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Valor *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newMovement.amount}
                  onChange={(e) => setNewMovement({ ...newMovement, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                  placeholder="0,00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Forma de Pagamento
                </label>
                <select
                  value={newMovement.paymentMethod}
                  onChange={(e) => setNewMovement({ ...newMovement, paymentMethod: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                >
                  {paymentMethods.map(payment => (
                    <option key={payment.id} value={(payment.name || '').toLowerCase().replace(/\s+/g, '_')}>
                      {payment.icon ? `${payment.icon} ` : ''}{payment.label || payment.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Observações
                </label>
                <textarea
                  value={newMovement.observations}
                  onChange={(e) => setNewMovement({ ...newMovement, observations: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm resize-none"
                  placeholder="Observações adicionais..."
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="w-full sm:flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddMovement}
                disabled={!newMovement.description || !newMovement.category || newMovement.amount <= 0}
                className="w-full sm:flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Abrir Caixa */}
      {showOpenModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Abrir caixa do dia</h3>
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-600 mb-1">Saldo do fechamento anterior:</p>
              <p className="text-2xl font-bold text-green-700">R$ {lastSessionBalance.toFixed(2)}</p>
              <p className="text-xs text-gray-500 mt-2">Este valor sera usado automaticamente como saldo inicial.</p>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowOpenModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">Cancelar</button>
              <button onClick={handleOpenCash} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">Abrir caixa</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Transferir para Cofre */}
      {showTransferToCofre && openSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Transferir para Cofre</h3>
            <p className="text-sm text-gray-600 mb-2">Saldo atual do caixa: R$ {(openSession.openingBalance + stats.totalIncome - stats.totalExpense).toFixed(2)}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Valor (R$)</label>
                <input type="number" step="0.01" value={transferAmount} onChange={(e) => setTransferAmount(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                <input type="text" value={transferObs} onChange={(e) => setTransferObs(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Opcional" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setShowTransferToCofre(false); setTransferAmount(0); setTransferObs(''); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">Cancelar</button>
              <button onClick={handleTransferToCofre} disabled={transferAmount <= 0} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Transferir do Cofre */}
      {showTransferFromCofre && openSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Transferir do Cofre</h3>
            <p className="text-sm text-gray-600 mb-2">Saldo do cofre: R$ {cofreBalance.toFixed(2)}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Valor (R$)</label>
                <input type="number" step="0.01" value={transferAmount} onChange={(e) => setTransferAmount(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                <input type="text" value={transferObs} onChange={(e) => setTransferObs(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Opcional" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setShowTransferFromCofre(false); setTransferAmount(0); setTransferObs(''); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">Cancelar</button>
              <button onClick={handleTransferFromCofre} disabled={transferAmount <= 0} className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Transferir de outro Caixa */}
      {showTransferFromCaixa && openSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Transferir de outro Caixa</h3>
            <p className="text-sm text-gray-600 mb-2">Selecione a sessão de origem (caixa fechado) e o valor a trazer para o caixa atual.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Caixa de origem</label>
                <select value={selectedSourceSessionId} onChange={(e) => setSelectedSourceSessionId(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                  <option value="">Selecione...</option>
                  {closedSessions.map(s => (
                    <option key={s.id} value={s.id}>
                      {new Date(s.openedAt).toLocaleDateString('pt-BR')} — Fechado: R$ {(s.closingBalance ?? 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Valor (R$)</label>
                <input type="number" step="0.01" value={transferAmount} onChange={(e) => setTransferAmount(parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                <input type="text" value={transferObs} onChange={(e) => setTransferObs(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Opcional" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setShowTransferFromCaixa(false); setTransferAmount(0); setTransferObs(''); setSelectedSourceSessionId(''); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">Cancelar</button>
              <button onClick={handleTransferFromCaixa} disabled={!selectedSourceSessionId || transferAmount <= 0} className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 text-sm">Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
