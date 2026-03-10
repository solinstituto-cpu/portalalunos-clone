import { useState, useEffect } from 'react';
import type { Product, Package } from '../types';
import { productService, packageService } from '../services/secretariaService';
import { currentUserHasPermission, getCurrentUser, logAccess } from '../../../lib/storage';

export default function EstoquePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [activeTab, setActiveTab] = useState<'products' | 'packages'>('products');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Gestão de Estoque');
    loadData();
  }, []);

  const loadData = async () => {
    const [currentProducts, currentPackages] = await Promise.all([
      productService.list(),
      packageService.list(),
    ]);
    setProducts(currentProducts);
    setPackages(currentPackages);
  };

  const canEditProducts = currentUserHasPermission('products_edit');
  const canDeleteProducts = currentUserHasPermission('products_delete');

  // Filtrar produtos
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filtrar pacotes
  const filteredPackages = packages.filter(pkg => {
    const matchesSearch = pkg.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || pkg.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Categorias únicas
  const productCategories = ['all', ...Array.from(new Set(products.map(p => p.category)))];
  const packageCategories = ['all', ...Array.from(new Set(packages.map(p => p.category)))];
  const categories = activeTab === 'products' ? productCategories : packageCategories;

  const handleSaveProduct = async (productData: Omit<Product, 'id' | 'createdAt'>) => {
    if (editingProduct) {
      await productService.update(editingProduct.id, productData);
    } else {
      await productService.create(productData);
    }
    await loadData();
    resetForm();
  };

  const handleSavePackage = async (packageData: Omit<Package, 'id' | 'createdAt'>) => {
    if (editingPackage) {
      await packageService.update(editingPackage.id, packageData);
    } else {
      await packageService.create(packageData);
    }
    await loadData();
    resetForm();
  };

  const handleUpdateStock = async (id: string, change: number, type: 'product' | 'package') => {
    if (type === 'product') {
      await productService.updateStock(id, change);
      const list = await productService.list();
      setProducts(list);
    } else {
      await packageService.updateStock(id, change);
      const list = await packageService.list();
      setPackages(list);
    }
  };

  const handleDelete = async (id: string, name: string, type: 'product' | 'package') => {
    if (!confirm(`Tem certeza que deseja excluir "${name}"?`)) return;
    if (type === 'product') {
      await productService.delete(id);
    } else {
      await packageService.delete(id);
    }
    await loadData();
  };

  // Resetar formulário
  const resetForm = () => {
    setEditingProduct(null);
    setEditingPackage(null);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              📦 Estoque
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Gerenciamento de produtos e pacotes de atendimento
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm"
          >
            ➕ {activeTab === 'products' ? 'Novo Produto' : 'Novo Pacote'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => { setActiveTab('products'); setSelectedCategory('all'); }}
              className={`px-6 py-3 text-sm font-medium ${
                activeTab === 'products'
                  ? 'border-b-2 border-orange-500 text-orange-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              🏥 Produtos
            </button>
            <button
              onClick={() => { setActiveTab('packages'); setSelectedCategory('all'); }}
              className={`px-6 py-3 text-sm font-medium ${
                activeTab === 'packages'
                  ? 'border-b-2 border-orange-500 text-orange-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              📦 Pacotes/Planos
            </button>
          </nav>
        </div>

        {/* Filtros */}
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder={`Buscar ${activeTab === 'products' ? 'produtos' : 'pacotes'}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'all' ? 'Todas as categorias' : category}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Lista de Items */}
        <div className="p-4 sm:p-6">
          {activeTab === 'products' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => (
                <div key={product.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm truncate">{product.name}</h3>
                      <p className="text-xs text-gray-600 truncate">{product.category}</p>
                      {product.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                      )}
                    </div>
                    <div className="ml-2">
                      <span className="text-lg font-bold text-green-600">
                        R$ {product.price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  
                  {/* Estoque */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-600">Estoque:</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateStock(product.id, -1, 'product')}
                        disabled={product.stockQuantity <= 0}
                        className="w-8 h-8 bg-red-500 text-white rounded-full hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        -
                      </button>
                      <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                        product.stockQuantity < 10
                          ? 'bg-red-100 text-red-800'
                          : product.stockQuantity < 30
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {product.stockQuantity}
                      </span>
                      <button
                        onClick={() => handleUpdateStock(product.id, 1, 'product')}
                        className="w-8 h-8 bg-green-500 text-white rounded-full hover:bg-green-600 text-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex justify-end gap-2">
                    {canEditProducts && (
                      <button
                        onClick={() => {
                          setEditingProduct(product);
                          setShowAddModal(true);
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs"
                      >
                        ✏️ Editar
                      </button>
                    )}
                    {canDeleteProducts && (
                      <button
                        onClick={() => handleDelete(product.id, product.name, 'product')}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-xs"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPackages.map((pkg) => (
                <div key={pkg.id} className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm truncate">{pkg.name}</h3>
                      <p className="text-xs text-blue-600 truncate">{pkg.category}</p>
                      {pkg.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{pkg.description}</p>
                      )}
                    </div>
                    <div className="ml-2 text-right">
                      <span className="text-lg font-bold text-blue-600">
                        R$ {pkg.price.toFixed(2)}
                      </span>
                      <div className="text-xs text-gray-600">
                        {pkg.sessions} sessões
                      </div>
                    </div>
                  </div>
                  
                  {/* Estoque */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-600">Disponível:</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateStock(pkg.id, -1, 'package')}
                        disabled={pkg.stockQuantity <= 0}
                        className="w-8 h-8 bg-red-500 text-white rounded-full hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        -
                      </button>
                      <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                        pkg.stockQuantity < 5
                          ? 'bg-red-100 text-red-800'
                          : pkg.stockQuantity < 15
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {pkg.stockQuantity}
                      </span>
                      <button
                        onClick={() => handleUpdateStock(pkg.id, 1, 'package')}
                        className="w-8 h-8 bg-green-500 text-white rounded-full hover:bg-green-600 text-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex justify-end gap-2">
                    {canEditProducts && (
                      <button
                        onClick={() => {
                          setEditingPackage(pkg);
                          setShowAddModal(true);
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs"
                      >
                        ✏️ Editar
                      </button>
                    )}
                    {canDeleteProducts && (
                      <button
                        onClick={() => handleDelete(pkg.id, pkg.name, 'package')}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-xs"
                      >
                        🗑️ Excluir
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(activeTab === 'products' ? filteredProducts : filteredPackages).length === 0 && (
            <div className="text-center py-12">
              <span className="text-4xl mb-4 block">{activeTab === 'products' ? '📦' : '🎁'}</span>
              <p className="text-gray-500">
                {searchTerm || selectedCategory !== 'all' 
                  ? `Nenhum ${activeTab === 'products' ? 'produto' : 'pacote'} encontrado` 
                  : `Nenhum ${activeTab === 'products' ? 'produto' : 'pacote'} cadastrado`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Add/Edit */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingProduct ? 'Editar Produto' : editingPackage ? 'Editar Pacote' : 
               activeTab === 'products' ? 'Novo Produto' : 'Novo Pacote'}
            </h3>
            
            {activeTab === 'products' ? (
              <ProductForm 
                product={editingProduct}
                onSave={handleSaveProduct}
                onCancel={resetForm}
              />
            ) : (
              <PackageForm
                package={editingPackage}
                onSave={handleSavePackage}
                onCancel={resetForm}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Componente do formulário de produto
function ProductForm({ 
  product, 
  onSave, 
  onCancel 
}: { 
  product: Product | null; 
  onSave: (data: Omit<Product, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    price: product?.price || 0,
    category: product?.category || '',
    stockQuantity: product?.stockQuantity || 0,
    description: product?.description || '',
    isActive: product?.isActive ?? true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.price <= 0) {
      alert('Nome e preço são obrigatórios!');
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Nome *</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Nome do produto"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Preço *</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={formData.price}
          onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="0,00"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Categoria *</label>
        <input
          type="text"
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Categoria do produto"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Estoque Inicial</label>
        <input
          type="number"
          min="0"
          value={formData.stockQuantity}
          onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value) || 0 })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="0"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Descrição do produto"
        />
      </div>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
        >
          {product ? 'Salvar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
}

// Componente do formulário de pacote
function PackageForm({ 
  package: pkg, 
  onSave, 
  onCancel 
}: { 
  package: Package | null; 
  onSave: (data: Omit<Package, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    name: pkg?.name || '',
    price: pkg?.price || 0,
    sessions: pkg?.sessions || 1,
    category: pkg?.category || '',
    stockQuantity: pkg?.stockQuantity || 0,
    description: pkg?.description || '',
    isActive: pkg?.isActive ?? true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.price <= 0 || formData.sessions <= 0) {
      alert('Nome, preço e número de sessões são obrigatórios!');
      return;
    }
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Pacote *</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Nome do pacote"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Preço *</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
            placeholder="0,00"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Sessões *</label>
          <input
            type="number"
            min="1"
            value={formData.sessions}
            onChange={(e) => setFormData({ ...formData, sessions: parseInt(e.target.value) || 1 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
            placeholder="1"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Categoria *</label>
        <input
          type="text"
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Ex: Fisioterapia, Psicologia, etc."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Disponibilidade Inicial</label>
        <input
          type="number"
          min="0"
          value={formData.stockQuantity}
          onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value) || 0 })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Quantos pacotes disponíveis"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500"
          placeholder="Descrição do pacote"
        />
      </div>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {pkg ? 'Salvar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
}
