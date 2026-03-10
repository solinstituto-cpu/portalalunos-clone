// Script para popular dados de demonstração e logs de acesso
import { 
  logAccess, 
  upsertStudent, 
  upsertEvent, 
  upsertMaterial,
  uid
} from '../lib/storage.ts';

// Função para simular alguns acessos
export function populateDemoAccessLogs() {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const minute = 60 * 1000;

  // Simular logs de diferentes tipos de acesso ao longo do dia
  const demoLogs = [
    {
      userId: 'user1',
      userName: 'João Silva',
      userRole: 'professor',
      action: 'Login',
      resource: 'Sistema',
      timestamp: now - 5 * minute
    },
    {
      userId: 'user2', 
      userName: 'Maria Santos',
      userRole: 'aluno',
      action: 'Visualização',
      resource: 'Materiais',
      timestamp: now - 10 * minute
    },
    {
      userId: 'user3',
      userName: 'Pedro Costa',
      userRole: 'admin',
      action: 'Criação',
      resource: 'Nova Turma',
      timestamp: now - 15 * minute
    },
    {
      userId: 'user4',
      userName: 'Ana Rodrigues',
      userRole: 'secretaria',
      action: 'Edição',
      resource: 'Dados do Aluno',
      timestamp: now - 20 * minute
    },
    {
      userId: 'user5',
      userName: 'Carlos Oliveira',
      userRole: 'professor',
      action: 'Visualização',
      resource: 'Agenda',
      timestamp: now - 30 * minute
    },
    {
      userId: 'user6',
      userName: 'Lucia Ferreira',
      userRole: 'aluno',
      action: 'Login',
      resource: 'Sistema',
      timestamp: now - 45 * minute
    },
    {
      userId: 'user7',
      userName: 'Roberto Lima',
      userRole: 'coordenador',
      action: 'Visualização',
      resource: 'Relatórios',
      timestamp: now - 1 * hour
    },
    {
      userId: 'user8',
      userName: 'Fernanda Alves',
      userRole: 'aluno',
      action: 'Visualização',
      resource: 'Provas Online',
      timestamp: now - 1.5 * hour
    }
  ];

  // Adicionar cada log
  demoLogs.forEach(log => {
    logAccess(log.userId, log.userName, log.userRole, log.action, log.resource);
  });

  console.log('✅ Logs de demonstração populados com sucesso!');
}

// Chamar a função quando o módulo for importado
if (typeof window !== 'undefined') {
  // Aguardar um pouco para garantir que o sistema está carregado
  setTimeout(() => {
    populateDemoAccessLogs();
  }, 1000);
}
