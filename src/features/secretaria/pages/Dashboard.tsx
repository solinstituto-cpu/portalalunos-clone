import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { SecretariaStats } from '../types';
import { getSecretariaStats } from '../services/secretariaService';
import { getCurrentUser, logAccess } from '../../../lib/storage';

export default function SecretariaDashboard() {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [stats, setStats] = useState<SecretariaStats>({
    cash: {
      dailyBalance: 0,
      dailyIncome: 0,
      dailyExpense: 0,
      monthlyBalance: 0,
    },
    patients: {
      total: 0,
      newThisWeek: 0,
      newThisMonth: 0,
    },
    appointments: {
      today: 0,
      tomorrow: 0,
      thisWeek: 0,
      pending: 0,
      paidTodayValue: 0,
      pendingValue: 0,
    },
    sales: {
      dailyTotal: 0,
      weeklyTotal: 0,
      monthlyTotal: 0,
    },
  });

  useEffect(() => {
    loadStats();
    
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Dashboard Secretaria');
    
    // Atualizar a cada 30 segundos para pegar vendas recentes
    const interval = setInterval(loadStats, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const data = await getSecretariaStats();
      setStats(data);
      setLastUpdated(new Date());
    } catch (e) {
      console.error('Erro ao carregar stats:', e);
    }
  };

  const quickActions = [
    {
      title: 'Caixa',
      description: 'Movimentações financeiras',
      href: '/secretaria/caixa',
      icon: '💰',
      color: 'bg-green-500',
      stats: `Saldo hoje: R$ ${stats.cash.dailyBalance.toFixed(2)}`,
    },
    {
      title: 'Vendas de Produtos',
      description: 'Sistema de vendas e estoque',
      href: '/secretaria/vendas',
      icon: '🛒',
      color: 'bg-blue-500',
      stats: `Vendas hoje: R$ ${stats.sales.dailyTotal.toFixed(2)}`,
    },
    {
      title: 'Serviços Ambulatoriais',
      description: 'Consultas e procedimentos',
      href: '/secretaria/consultas',
      icon: '🏥',
      color: 'bg-purple-500',
      stats: stats.appointments.pendingValue > 0 
        ? `R$ ${stats.appointments.pendingValue.toFixed(2)} a receber`
        : `${stats.appointments.pending} agendamentos pendentes`,
    },
    {
      title: 'Agenda de Consultas',
      description: 'Agendamentos Particulares',
      href: '/secretaria/consultas',
      icon: '📅',
      color: 'bg-orange-500',
      stats: `${stats.appointments.today} consultas hoje`,
    },
  ];

  const overviewCards = [
    {
      title: 'Pacientes Total',
      value: stats.patients.total,
      subtitle: `+${stats.patients.newThisWeek} esta semana`,
      icon: '👥',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Consultas Hoje',
      value: stats.appointments.today,
      subtitle: stats.appointments.paidTodayValue > 0 || stats.appointments.pendingValue > 0
        ? `R$ ${stats.appointments.paidTodayValue.toFixed(2)} pago | R$ ${stats.appointments.pendingValue.toFixed(2)} pendente`
        : `${stats.appointments.tomorrow} amanhã`,
      icon: '🩺',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Vendas do Mês',
      value: `R$ ${stats.sales.monthlyTotal.toFixed(0)}`,
      subtitle: `R$ ${stats.sales.dailyTotal.toFixed(2)} hoje (produtos + consultas)`,
      icon: '💳',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Saldo Mensal',
      value: `R$ ${stats.cash.monthlyBalance.toFixed(0)}`,
      subtitle: `R$ ${stats.cash.dailyBalance.toFixed(0)} hoje`,
      icon: '💰',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              🏥 Secretaria - Painel de Controle
            </h1>
            <p className="text-base lg:text-lg text-gray-600">
              Gestão completa de atendimentos, vendas e movimentações financeiras
            </p>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-sm text-gray-500 mb-1">
              Última atualização
            </div>
            <div className="text-xl font-semibold text-gray-900">
              {lastUpdated
                ? lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Cards de Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 xl:gap-6">
        {overviewCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
            <div className="flex items-center">
              <div className={`p-2 md:p-3 rounded-lg ${card.bgColor}`}>
                <span className="text-xl md:text-2xl">{card.icon}</span>
              </div>
              <div className="ml-3 md:ml-4 flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-500 mb-1 truncate">
                  {card.title}
                </p>
                <p className={`text-xl md:text-2xl font-bold ${card.color} truncate`}>
                  {card.value}
                </p>
                <p className="text-xs text-gray-500 mt-1 truncate">
                  {card.subtitle}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Ações Rápidas */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
        <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-4 md:mb-6">
          Ações Rápidas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 xl:gap-6">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.href}
              className="block p-3 md:p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 group"
            >
              <div className="flex items-center mb-2 md:mb-3">
                <div className={`w-10 h-10 md:w-12 md:h-12 rounded-lg ${action.color} flex items-center justify-center text-white text-lg md:text-xl group-hover:scale-110 transition-transform duration-200`}>
                  {action.icon}
                </div>
                <div className="ml-3 flex-1 min-w-0">
                  <h3 className="font-semibold text-sm md:text-base text-gray-900 group-hover:text-orange-600 transition-colors duration-200 truncate">
                    {action.title}
                  </h3>
                </div>
              </div>
              <p className="text-xs md:text-sm text-gray-600 mb-1 md:mb-2 line-clamp-2">
                {action.description}
              </p>
              <p className="text-xs font-medium text-gray-500 truncate">
                {action.stats}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Link para Gestão de Pacientes */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Gestão de Pacientes
            </h2>
            <p className="text-base text-gray-600">
              Cadastro, busca e gerenciamento completo de pacientes
            </p>
          </div>
          <Link
            to="/secretaria/pacientes"
            className="inline-flex items-center justify-center px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors duration-200 whitespace-nowrap text-base font-medium"
          >
            <span className="mr-2">👥</span>
            Ver Pacientes
          </Link>
        </div>
      </div>

      {/* Botão de Atualização */}
      <div className="flex justify-center">
        <button
          onClick={loadStats}
          className="inline-flex items-center px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Atualizar Dados
        </button>
      </div>
    </div>
  );
}
