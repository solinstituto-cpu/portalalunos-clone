// Script para testar as funcionalidades de vendas e consultas
// Execute no console do navegador para criar dados de exemplo

function criarDadosExemplo() {
  // Produtos de exemplo
  const produtos = [
    {
      id: 'prod_001',
      name: 'Paracetamol 500mg',
      category: 'Medicamentos',
      description: 'Analgésico e antitérmico',
      price: 15.50,
      stockQuantity: 100,
      minStock: 10,
      supplier: 'Farmácia Central',
      barcode: '7891234567890',
      isActive: true,
      createdAt: Date.now() - 86400000, // 1 dia atrás
    },
    {
      id: 'prod_002',
      name: 'Dipirona 500mg',
      category: 'Medicamentos',
      description: 'Analgésico, antitérmico e antiespasmódico',
      price: 12.80,
      stockQuantity: 75,
      minStock: 15,
      supplier: 'Farmácia Central',
      barcode: '7891234567891',
      isActive: true,
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'prod_003',
      name: 'Álcool 70% - 1L',
      category: 'Higiene e Limpeza',
      description: 'Álcool etílico hidratado 70%',
      price: 8.90,
      stockQuantity: 50,
      minStock: 10,
      supplier: 'Distribuidora Médica',
      barcode: '7891234567892',
      isActive: true,
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'prod_004',
      name: 'Seringa 5ml',
      category: 'Materiais Médicos',
      description: 'Seringa descartável 5ml com agulha',
      price: 2.50,
      stockQuantity: 200,
      minStock: 50,
      supplier: 'Materiais Hospitalares LTDA',
      barcode: '7891234567893',
      isActive: true,
      createdAt: Date.now() - 86400000,
    }
  ];

  // Salvar produtos no localStorage
  localStorage.setItem('secretaria_products', JSON.stringify(produtos));
  console.log('✅ Produtos de exemplo criados:', produtos.length);

  // Criar algumas vendas de exemplo
  const vendas = [
    {
      id: 'sale_001',
      type: 'produto',
      items: [
        {
          productId: 'prod_001',
          productName: 'Paracetamol 500mg',
          quantity: 2,
          unitPrice: 15.50,
          subtotal: 31.00
        }
      ],
      customerName: 'João Silva',
      customerDocument: '123.456.789-00',
      totalAmount: 31.00,
      paymentMethod: 'dinheiro',
      date: Date.now() - 3600000, // 1 hora atrás
      soldBy: 'Admin',
      status: 'pago',
      createdAt: Date.now() - 3600000,
    },
    {
      id: 'sale_002',
      type: 'produto',
      items: [
        {
          productId: 'prod_002',
          productName: 'Dipirona 500mg',
          quantity: 1,
          unitPrice: 12.80,
          subtotal: 12.80
        },
        {
          productId: 'prod_003',
          productName: 'Álcool 70% - 1L',
          quantity: 2,
          unitPrice: 8.90,
          subtotal: 17.80
        }
      ],
      customerName: 'Maria Santos',
      customerDocument: '987.654.321-00',
      totalAmount: 30.60,
      paymentMethod: 'pix',
      date: Date.now() - 7200000, // 2 horas atrás
      soldBy: 'Admin',
      status: 'pago',
      createdAt: Date.now() - 7200000,
    }
  ];

  // Salvar vendas
  localStorage.setItem('secretaria_sales', JSON.stringify(vendas));
  console.log('✅ Vendas de exemplo criadas:', vendas.length);

  // Criar pacientes de exemplo
  const pacientes = [
    {
      id: 'pac_001',
      name: 'Ana Costa',
      document: '111.222.333-44',
      phone: '(11) 99999-1111',
      email: 'ana.costa@email.com',
      birthDate: '1985-03-15',
      address: 'Rua das Flores, 123',
      isActive: true,
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'pac_002',
      name: 'Carlos Oliveira',
      document: '555.666.777-88',
      phone: '(11) 99999-2222',
      email: 'carlos.oliveira@email.com',
      birthDate: '1978-08-20',
      address: 'Av. Principal, 456',
      isActive: true,
      createdAt: Date.now() - 86400000,
    }
  ];

  localStorage.setItem('secretaria_patients', JSON.stringify(pacientes));
  console.log('✅ Pacientes de exemplo criados:', pacientes.length);

  // Criar profissionais de exemplo
  const profissionais = [
    {
      id: 'prof_001',
      name: 'Dr. José Silva',
      specialty: 'Cardiologia',
      document: '123.456.789-00',
      phone: '(11) 99999-3333',
      email: 'dr.jose@clinica.com',
      prices: [
        { id: 'price_001', value: 150.00, description: 'Consulta Cardiológica' },
        { id: 'price_002', value: 200.00, description: 'Eletrocardiograma' }
      ],
      isActive: true,
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'prof_002',
      name: 'Dra. Maria Ferreira',
      specialty: 'Nutrição',
      document: '987.654.321-00',
      phone: '(11) 99999-4444',
      email: 'dra.maria@clinica.com',
      prices: [
        { id: 'price_003', value: 120.00, description: 'Consulta Nutricional' },
        { id: 'price_004', value: 80.00, description: 'Avaliação Corporal' }
      ],
      isActive: true,
      createdAt: Date.now() - 86400000,
    }
  ];

  localStorage.setItem('secretaria_professionals', JSON.stringify(profissionais));
  console.log('✅ Profissionais de exemplo criados:', profissionais.length);

  // Criar consultas de exemplo
  const consultas = [
    {
      id: 'appt_001',
      patientId: 'pac_001',
      patientName: 'Ana Costa',
      professionalId: 'prof_001',
      professionalName: 'Dr. José Silva',
      roomId: 'room_001',
      roomName: 'Consultório 1',
      date: Date.now() + 3600000, // 1 hora no futuro
      duration: 30,
      status: 'agendado',
      type: 'individual',
      selectedPrice: {
        id: 'price_001',
        value: 150.00,
        description: 'Consulta Cardiológica'
      },
      paymentStatus: 'paid',
      paymentMethod: 'cartao_debito',
      observations: 'Paciente com histórico de hipertensão',
      createdBy: 'admin',
      createdAt: Date.now() - 1800000, // 30 min atrás
    },
    {
      id: 'appt_002',
      patientId: 'pac_002',
      patientName: 'Carlos Oliveira',
      professionalId: 'prof_002',
      professionalName: 'Dra. Maria Ferreira',
      roomId: 'room_002',
      roomName: 'Consultório 2',
      date: Date.now() + 7200000, // 2 horas no futuro
      duration: 45,
      status: 'agendado',
      type: 'individual',
      selectedPrice: {
        id: 'price_003',
        value: 120.00,
        description: 'Consulta Nutricional'
      },
      paymentStatus: 'pending',
      paymentMethod: undefined,
      observations: 'Primeira consulta - avaliação geral',
      createdBy: 'admin',
      createdAt: Date.now() - 3600000, // 1 hora atrás
    }
  ];

  localStorage.setItem('secretaria_appointments', JSON.stringify(consultas));
  console.log('✅ Consultas de exemplo criadas:', consultas.length);

  // Criar movimentações do caixa para as vendas e consultas pagas
  const movimentacoes = [
    // Vendas
    {
      id: 'cash_001',
      description: 'Venda de produtos - Cliente: João Silva - Itens: Paracetamol 500mg (2x)',
      type: 'entrada',
      category: 'Vendas de Produtos',
      amount: 31.00,
      paymentMethod: 'dinheiro',
      date: Date.now() - 3600000,
      userId: 'admin',
      userName: 'Admin',
      observations: 'Venda #sale_001',
      createdAt: Date.now() - 3600000,
    },
    {
      id: 'cash_002',
      description: 'Venda de produtos - Cliente: Maria Santos - Itens: Dipirona 500mg (1x), Álcool 70% - 1L (2x)',
      type: 'entrada',
      category: 'Vendas de Produtos',
      amount: 30.60,
      paymentMethod: 'pix',
      date: Date.now() - 7200000,
      userId: 'admin',
      userName: 'Admin',
      observations: 'Venda #sale_002',
      createdAt: Date.now() - 7200000,
    },
    // Consultas
    {
      id: 'cash_003',
      description: 'Consulta - Paciente: Ana Costa - Serviço: Dr. José Silva - Consulta Cardiológica',
      type: 'entrada',
      category: 'Consultas',
      amount: 150.00,
      paymentMethod: 'cartao_debito',
      date: Date.now() - 1800000,
      userId: 'admin',
      userName: 'Admin',
      observations: 'Consulta #appt_001 - ' + new Date(Date.now() + 3600000).toLocaleDateString('pt-BR'),
      createdAt: Date.now() - 1800000,
    },
    // Algumas saídas de exemplo
    {
      id: 'cash_004',
      description: 'Compra de medicamentos para estoque',
      type: 'saida',
      category: 'Medicamentos',
      amount: 500.00,
      paymentMethod: 'transferencia',
      date: Date.now() - 14400000, // 4 horas atrás
      userId: 'admin',
      userName: 'Admin',
      observations: 'Reposição de estoque',
      createdAt: Date.now() - 14400000,
    },
    {
      id: 'cash_005',
      description: 'Material de escritório',
      type: 'saida',
      category: 'Material de Escritório',
      amount: 75.50,
      paymentMethod: 'dinheiro',
      date: Date.now() - 10800000, // 3 horas atrás
      userId: 'admin',
      userName: 'Admin',
      observations: 'Papel, canetas e grampos',
      createdAt: Date.now() - 10800000,
    }
  ];

  // Salvar movimentações
  localStorage.setItem('secretaria_cash_movements', JSON.stringify(movimentacoes));
  console.log('✅ Movimentações do caixa criadas:', movimentacoes.length);

  console.log('🎉 Dados de exemplo criados com sucesso!');
  console.log('📊 Resumo:');
  console.log('- Produtos:', produtos.length);
  console.log('- Vendas:', vendas.length);
  console.log('- Pacientes:', pacientes.length);
  console.log('- Profissionais:', profissionais.length);
  console.log('- Consultas:', consultas.length);
  console.log('- Movimentações de caixa:', movimentacoes.length);
  console.log('💡 Agora você pode testar todas as funcionalidades no sistema!');
  console.log('');
  console.log('🔄 Para testar a integração:');
  console.log('1. Vá para Consultas e mude o status de pagamento da consulta pendente');
  console.log('2. Vá para Caixa e veja a movimentação aparecer automaticamente');
  console.log('3. Faça uma nova venda e veja aparecer no caixa');
  console.log('4. Gere relatórios em PDF das movimentações');
}

// Para usar: execute criarDadosExemplo() no console do navegador
console.log('📋 Script de teste carregado!');
console.log('🔧 Para criar dados de exemplo, execute: criarDadosExemplo()');
