import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, Package } from 'lucide-react';
import { useCatalog } from '../../hooks/useCatalog';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Catalog = () => {
  const { products, loading, fetchProducts, addProduct, updateProduct, deleteProduct } = useCatalog();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false); // Adicionamos estado de carregamento
  
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', type: 'individual', visible: true
  });

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleOpenModal = (product = null) => {
    if (product) {
      setFormData({ ...product });
      setEditingId(product.id);
    } else {
      setFormData({ name: '', description: '', price: '', type: 'individual', visible: true });
      setEditingId(null);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Magia para aceitar "15,00" ou "15.00" e converter para número matemático certinho
      const priceString = String(formData.price).replace(',', '.');
      const dataToSave = { ...formData, price: Number(priceString) };
      
      if (editingId) {
        await updateProduct(editingId, dataToSave);
      } else {
        await addProduct(dataToSave);
      }
      
      setIsModalOpen(false);
    } catch (error) {
      alert("Erro ao salvar! Verifique o console.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleVisibility = async (product) => {
    await updateProduct(product.id, { visible: !product.visible });
  };

  const handleDelete = async (id) => {
    if (window.confirm("Tem certeza que deseja excluir este produto?")) {
      await deleteProduct(id);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <Package /> Catálogo de Produtos
          </h1>
          <p className="text-gray-500 text-sm">Gerencie o que aparece na loja online.</p>
        </div>
        <Button onClick={() => handleOpenModal()}><Plus size={20} /> Novo Produto</Button>
      </div>

      {loading ? (
        <p className="text-gray-500 text-center py-10 animate-pulse">Carregando catálogo...</p>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl shadow-sm">
          <Package size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200">Nenhum cookie cadastrado</h2>
          <p className="text-gray-500 mb-6">Sua vitrine está vazia. Cadastre o primeiro!</p>
          <Button onClick={() => handleOpenModal()} className="mx-auto"><Plus size={20} /> Cadastrar Cookie</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(product => (
            <Card key={product.id} className={`flex flex-col transition-all ${!product.visible && 'opacity-50 grayscale'}`}>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-gray-800 dark:text-white">{product.name}</h3>
                <span className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded-full uppercase font-bold text-gray-600 dark:text-gray-300">
                  {product.type}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-4 flex-1">{product.description}</p>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                <span className="font-black text-brand-dark dark:text-brand-light">
                  R$ {Number(product.price).toFixed(2).replace('.', ',')}
                </span>
                
                <div className="flex gap-2">
                  <button onClick={() => handleToggleVisibility(product)} className="p-2 text-gray-500 hover:text-brand transition" title="Alternar Visibilidade">
                    {product.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                  <button onClick={() => handleOpenModal(product)} className="p-2 text-blue-500 hover:text-blue-700 transition" title="Editar">
                    <Edit size={18} />
                  </button>
                  <button onClick={() => handleDelete(product.id)} className="p-2 text-red-500 hover:text-red-700 transition" title="Excluir">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal de Criar/Editar Produto */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Produto" : "Novo Produto"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Nome do Produto" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: Cookie Tradicional" />
          
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Descrição</label>
            <textarea required className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand dark:bg-gray-800 dark:border-gray-600 dark:text-white"
              rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Ex: Delicioso cookie com gotas de chocolate belga."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* O SEGREDO ESTAVA AQUI: Trocamos o type="number" por "text" para não bugar o HTML */}
            <Input required type="text" label="Preço (R$)" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} placeholder="Ex: 15,00" />
            
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo</label>
              <select className="px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-brand dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                <option value="individual">Individual</option>
                <option value="combo">Combo</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 mt-2 cursor-pointer">
            <input type="checkbox" checked={formData.visible} onChange={e => setFormData({...formData, visible: e.target.checked})} className="w-5 h-5 text-brand rounded focus:ring-brand" />
            <span className="text-gray-700 dark:text-gray-300 font-medium">Exibir na loja online (Público)</span>
          </label>

          <Button type="submit" className="mt-4" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : (editingId ? 'Salvar Alterações' : 'Cadastrar Produto')}
          </Button>
        </form>
      </Modal>
    </div>
  );
};
