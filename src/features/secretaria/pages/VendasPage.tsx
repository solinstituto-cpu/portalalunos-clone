import { useState, useEffect } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { productService, salesService, cashService, getPaymentMethods, getDocumentSettings } from '../services/secretariaService';
import { formatProductSaleMovementDescription } from '../utils/cashMovementDescription';
import type { Product, Sale, SaleItem } from '../types';
import jsPDF from 'jspdf';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

interface PaymentMethodRow {
  id: string;
  name: string;
  label?: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface SaleRecord {
  id: string;
  date: string;
  dateTimestamp: number;
  customerName: string;
  customerCpf: string;
  items: CartItem[];
  total: number;
  paymentMethod: string;
  discount: number;
  finalTotal: number;
}

export default function VendasPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRow[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [customerName, setCustomerName] = useState('');
  const [customerCpf, setCustomerCpf] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [discount, setDiscount] = useState(0);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const now = new Date();
  const [dateStart, setDateStart] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10));
  const [dateEnd, setDateEnd] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    loadData();
  }, [showHistory]);

  const loadData = async () => {
    const [stockProducts, savedPaymentMethods, productSales] = await Promise.all([
      productService.list(),
      getPaymentMethods(),
      salesService.listProductSales(),
    ]);
    const activeProducts = stockProducts.filter((p: Product) => p.isActive && p.stockQuantity > 0);
    setProducts(activeProducts);
    setPaymentMethods(savedPaymentMethods);
    if (savedPaymentMethods.length > 0) {
      setSelectedPaymentMethod(prev => prev || savedPaymentMethods[0].name);
    }
    const salesForDisplay = productSales.map((sale: Sale & { createdAt?: number }) => {
      const ts = sale.createdAt ?? sale.date;
      return {
      id: sale.id,
      date: new Date(ts).toLocaleString('pt-BR'),
      dateTimestamp: typeof ts === 'number' ? ts : new Date(ts).getTime(),
      customerName: sale.customerName || 'Cliente não informado',
      customerCpf: sale.customerDocument || '',
      items: sale.items.map((item: SaleItem) => ({
        product: {
          id: item.productId,
          name: item.productName,
          price: item.unitPrice,
          stockQuantity: 0,
          category: '',
          isActive: true,
          createdAt: 0
        },
        quantity: item.quantity
      })),
      total: sale.totalAmount,
      paymentMethod: sale.paymentMethod,
      discount: 0,
      finalTotal: sale.totalAmount
    };
    });
    setSales(salesForDisplay);
  };

  const addToCart = (product: Product) => {
    if (product.stockQuantity <= 0) {
      alert('Produto sem estoque!');
      return;
    }

    const existingItem = cart.find(item => item.product.id === product.id);
    if (existingItem) {
      if (existingItem.quantity >= product.stockQuantity) {
        alert('Quantidade máxima atingida para este produto!');
        return;
      }
      setCart(cart.map(item =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const product = products.find(p => p.id === productId);
    if (product && quantity > product.stockQuantity) {
      alert('Quantidade maior que o estoque disponível!');
      return;
    }

    setCart(cart.map(item =>
      item.product.id === productId
        ? { ...item, quantity }
        : item
    ));
  };

  const calculateTotal = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    return subtotal;
  };

  const calculateFinalTotal = () => {
    const subtotal = calculateTotal();
    return Math.max(0, subtotal - discount);
  };

  const generateSalePDF = async (saleData: {
    customerName: string;
    customerCpf?: string;
    items: { productName: string; quantity: number; unitPrice: number; subtotal: number }[];
    total: number;
    paymentMethod: string;
    saleId: string;
  }) => {
    const settings = await getDocumentSettings();
    const companyName = settings?.company_name || 'Instituto Sol';
    const primaryColor = settings?.primary_color || '#f97316';
    const [r, g, b] = hexToRgb(primaryColor);
    const pdf = new jsPDF();
    const pageW = 210; // A4 width in mm
    let y = 10;

    // Faixa laranja no topo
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
    pdf.text('Comprovante de Venda', settings?.logo_base64 ? 52 : 14, 24);
    pdf.text(`Venda #${saleData.saleId} · ${new Date().toLocaleString('pt-BR')}`, settings?.logo_base64 ? 52 : 14, 30);

    pdf.setTextColor(0, 0, 0);
    y = 46;
    pdf.setFontSize(12);
    pdf.setTextColor(80, 80, 80);
    pdf.text('Cliente', 14, y);
    pdf.setTextColor(0, 0, 0);
    y += 7;
    pdf.setFontSize(11);
    pdf.text(saleData.customerName, 14, y);
    if (saleData.customerCpf) {
      y += 6;
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`CPF: ${saleData.customerCpf}`, 14, y);
      pdf.setTextColor(0, 0, 0);
    }
    y += 14;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(14, y, pageW - 14, y);
    y += 10;
    pdf.setFontSize(12);
    pdf.setTextColor(80, 80, 80);
    pdf.text('Itens', 14, y);
    y += 8;
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    saleData.items.forEach((item, i) => {
      pdf.text(`${i + 1}. ${item.productName}`, 14, y);
      pdf.text(`Qtd: ${item.quantity}`, 90, y);
      pdf.text(`R$ ${item.unitPrice.toFixed(2)}`, 120, y);
      pdf.text(`R$ ${item.subtotal.toFixed(2)}`, 160, y);
      y += 7;
    });
    y += 6;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(14, y, pageW - 14, y);
    y += 10;
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Total', 14, y);
    pdf.text(`R$ ${saleData.total.toFixed(2)}`, 160, y);
    pdf.setFont('helvetica', 'normal');
    y += 8;
    pdf.setFontSize(10);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`Forma de pagamento: ${saleData.paymentMethod}`, 14, y);
    y += 14;
    pdf.setFontSize(10);
    pdf.setTextColor(120, 120, 120);
    pdf.text('Obrigado pela preferência!', 14, y);
    pdf.text(`${companyName}`, 14, y + 6);

    pdf.save(`comprovante-venda-${saleData.saleId}.pdf`);
  };

  const completeSale = async () => {
    if (cart.length === 0) {
      alert('Carrinho está vazio!');
      return;
    }

    if (!customerName.trim()) {
      alert('Nome do cliente é obrigatório!');
      return;
    }

    if (!selectedPaymentMethod) {
      alert('Selecione uma forma de pagamento!');
      return;
    }

    // Usar o serviço para criar a venda (que atualiza o estoque automaticamente)
    try {
      const saleItems = cart.map(item => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price,
        subtotal: item.product.price * item.quantity
      }));

      // Mapear forma de pagamento para o formato correto
      let paymentMethodMapped: 'dinheiro' | 'cartao' | 'pix' = 'dinheiro';
      if (selectedPaymentMethod.toLowerCase().includes('cartao') || selectedPaymentMethod.toLowerCase().includes('débito') || selectedPaymentMethod.toLowerCase().includes('crédito')) {
        paymentMethodMapped = 'cartao';
      } else if (selectedPaymentMethod.toLowerCase().includes('pix')) {
        paymentMethodMapped = 'pix';
      }

      const newSale = await salesService.createProductSale({
        items: saleItems,
        customerName: customerName.trim(),
        customerDocument: customerCpf.trim() || undefined,
        totalAmount: calculateFinalTotal(),
        paymentMethod: paymentMethodMapped,
        soldBy: 'current_user'
      });
      if (!newSale) {
        alert('Erro ao registrar venda. Tente novamente.');
        return;
      }

      // Lançar entrada no caixa (venda de produtos)
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      const cashPaymentMethod = paymentMethodMapped === 'pix' ? 'pix' : paymentMethodMapped === 'cartao' ? 'cartao_debito' : 'dinheiro';
      await cashService.addMovement({
        date: Date.now(),
        description: formatProductSaleMovementDescription(saleItems, customerName.trim() || undefined),
        type: 'entrada',
        category: 'Venda de produtos',
        amount: calculateFinalTotal(),
        paymentMethod: cashPaymentMethod,
        userId: currentUser.id || 'unknown',
        userName: currentUser.name || 'Usuário',
        clientName: customerName.trim() || undefined,
      });

      // Estoque já é atualizado automaticamente em createProductSale

      await generateSalePDF({
        customerName: customerName.trim(),
        customerCpf: customerCpf.trim(),
        items: saleItems,
        total: calculateFinalTotal(),
        paymentMethod: selectedPaymentMethod,
        saleId: newSale.id
      });

      await loadData();

      // Limpar carrinho e formulário
      setCart([]);
      setCustomerName('');
      setCustomerCpf('');
      setDiscount(0);

      console.log('✅ Venda finalizada com sucesso!', newSale);
      alert('Venda realizada com sucesso! PDF gerado automaticamente.');
    } catch (error) {
      console.error('❌ Erro ao finalizar venda:', error);
      const errorMessage = error instanceof Error ? error.message : 'Tente novamente.';
      alert(`Erro ao finalizar venda: ${errorMessage}`);
      return;
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todos' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['Todos', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredSales = sales.filter((sale) => {
    const d = sale.dateTimestamp;
    const [sy, sm, sd] = dateStart.split('-').map(Number);
    const [ey, em, ed] = dateEnd.split('-').map(Number);
    const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0).getTime();
    const end = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
    return d >= start && d <= end;
  });

  const exportHistoryCSV = () => {
    const headers = ['Data', 'Cliente', 'CPF', 'Itens', 'Total (R$)', 'Pagamento'];
    const rows = filteredSales.map((sale) => [
      sale.date,
      `"${(sale.customerName || '').replace(/"/g, '""')}"`,
      `"${(sale.customerCpf || '').replace(/"/g, '""')}"`,
      `"${sale.items.map((i) => `${i.product.name} x${i.quantity}`).join('; ').replace(/"/g, '""')}"`,
      sale.finalTotal.toFixed(2).replace('.', ','),
      `"${(sale.paymentMethod || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historico-vendas-${dateStart}-${dateEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (showHistory) {
    return (
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold">📊 Histórico de Vendas</h1>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-gray-600">Data inicial</label>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
            <label className="text-sm text-gray-600">Data final</label>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
            <button
              onClick={exportHistoryCSV}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
              title="Exportar planilha CSV"
            >
              📊 Exportar CSV
            </button>
            <button
              onClick={() => setShowHistory(false)}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              ← Voltar às Vendas
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Itens</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pagamento</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{sale.customerName}</div>
                      {sale.customerCpf && <div className="text-sm text-gray-500">{sale.customerCpf}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {sale.items.map((item, index) => (
                        <div key={index}>
                          {item.product.name} x{item.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">R$ {sale.total.toFixed(2)}</div>
                      {sale.discount > 0 && (
                        <div className="text-sm text-green-600">
                          Desconto: -R$ {sale.discount.toFixed(2)}
                        </div>
                      )}
                      <div className="text-sm font-medium text-gray-900">
                        Total: R$ {sale.finalTotal.toFixed(2)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.paymentMethod}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => generateSalePDF({
                          customerName: sale.customerName,
                          customerCpf: sale.customerCpf,
                          items: sale.items.map(item => ({
                            productId: item.product.id,
                            productName: item.product.name,
                            quantity: item.quantity,
                            unitPrice: item.product.price,
                            subtotal: item.product.price * item.quantity
                          })),
                          total: sale.finalTotal,
                          paymentMethod: sale.paymentMethod,
                          saleId: sale.id
                        })}
                        className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors"
                        title="Gerar PDF"
                      >
                        📄 PDF
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      Nenhuma venda no período selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>🛒 Vendas de Produtos</h1>
        <button
          onClick={() => setShowHistory(true)}
          className={`px-4 py-2 rounded-lg transition-colors ${isDark ? 'bg-gray-600 text-gray-100 hover:bg-gray-500 border border-gray-500' : 'bg-gray-500 text-white hover:bg-gray-600'}`}
        >
          Ver Histórico
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Produtos */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">📦 Produtos Disponíveis</h2>
            
            {/* Filtros */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Buscar produto</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Digite o nome do produto..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 placeholder-gray-500 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grid de Produtos */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => (
                <div key={product.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <h3 className="font-medium text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">{product.category}</p>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-lg font-bold text-blue-600">
                      R$ {product.price.toFixed(2)}
                    </span>
                    <span className={`text-sm ${product.stockQuantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      Estoque: {product.stockQuantity}
                    </span>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    disabled={product.stockQuantity <= 0}
                    className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                      product.stockQuantity > 0
                        ? 'bg-blue-500 text-white hover:bg-blue-600'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {product.stockQuantity > 0 ? 'Adicionar ao Carrinho' : 'Sem Estoque'}
                  </button>
                </div>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Nenhum produto encontrado
              </div>
            )}
          </div>
        </div>

        {/* Carrinho e Finalização */}
        <div className="space-y-6">
          {/* Carrinho */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">🛒 Carrinho</h2>
            
            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Carrinho vazio</p>
            ) : (
              <>
                <div className="space-y-3 mb-4">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium">{item.product.name}</h4>
                        <p className="text-xs text-gray-500">R$ {item.product.price.toFixed(2)} cada</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                          className="w-6 h-6 rounded bg-gray-200 text-gray-600 hover:bg-gray-300 text-xs"
                        >
                          -
                        </button>
                        <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                          className="w-6 h-6 rounded bg-gray-200 text-gray-600 hover:bg-gray-300 text-xs"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="w-6 h-6 rounded bg-red-500 text-white hover:bg-red-600 text-xs"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>R$ {calculateTotal().toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Desconto:</span>
                      <span>-R$ {discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
                    <span>Total:</span>
                    <span>R$ {calculateFinalTotal().toFixed(2)}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Finalização da Venda */}
          {cart.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">💳 Finalizar Venda</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome do Cliente *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Digite o nome do cliente"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CPF (opcional)
                  </label>
                  <input
                    type="text"
                    value={customerCpf}
                    onChange={(e) => setCustomerCpf(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="000.000.000-00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Forma de Pagamento *
                  </label>
                  <select
                    value={selectedPaymentMethod}
                    onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {paymentMethods.length === 0 ? (
                      <option value="">Carregando formas de pagamento...</option>
                    ) : (
                      paymentMethods.map(method => (
                        <option key={method.id} value={method.name}>
                          {method.label ?? method.name}
                        </option>
                      ))
                    )}
                  </select>
                  {paymentMethods.length === 0 && (
                    <p className="text-sm text-red-600 mt-1">
                      Nenhuma forma de pagamento encontrada. Vá em Configurações para cadastrar.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Desconto (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={calculateTotal()}
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={completeSale}
                  className="w-full bg-green-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-green-600 transition-colors"
                >
                  ✅ Finalizar Venda
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
