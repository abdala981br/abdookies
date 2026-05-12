import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, Package, Target, CalendarOff, Store, ArrowRight } from 'lucide-react';
import { useCatalog } from '../../hooks/useCatalog';
import { useInventory } from '../../hooks/useInventory';
import { useOperations } from '../../hooks/useOperations'; 
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Catalog = () => {
  const { products, blockedDates, loading, fetchProducts, addProduct, updateProduct, deleteProduct, addBlockedPeriod, removeBlockedPeriod } = useCatalog();
  const { ingredients, baseRecipes, fetchInventory } = useInventory();
  const { pendingOrders, fetchPendingOrders } = useOperations(); 
  
  const [activeTab, setActiveTab] = useState('products');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // ADICIONAMOS O CAMPO "WEIGHT" AQUI!
  const [formData, setFormData] = useState({ name: '', description: '', price: '', weight: '', type: 'individual', visible: true, recipeItems: [] });

  const [periodForm, setPeriodForm] = useState({ startDate: '', endDate: '', reason: '' });

  useEffect(() => { fetchProducts(); fetchInventory(); fetchPendingOrders(); }, [fetchProducts, fetchInventory, fetchPendingOrders]);

  const handleOpenModal = (product = null) => {
    if (product) { setFormData({ ...product, weight: product.weight || '', recipeItems: product.recipeItems || [] }); setEditingId(product.id); } 
    else { setFormData({ name: '', description: '', price: '', weight: '', type: 'individual', visible: true, recipeItems: [] }); setEditingId(null); }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const priceString = String(formData.price).replace(',', '.');
      const dataToSave = { ...formData, price: Number(priceString), weight: Number(formData.weight) || 0 };
      if (editingId) await updateProduct(editingId, dataToSave);
      else await addProduct(dataToSave);
      setIsModalOpen(false);
    } catch (error) { alert("Erro ao salvar."); } 
    finally { setIsSubmitting(false); }
  };

  const addRecipeItem = (e) => {
    const value = e.target.value;
    if (!value) return;
    const [type, id] = value.split('|'); 
    const exists = formData.recipeItems.find(i => i.id === id);
    if (!exists) setFormData({ ...formData, recipeItems: [...formData.recipeItems, { id, type, amount: 0 }] });
  };

  const handleAddPeriod = () => {
    if(!periodForm.startDate || !periodForm.reason) return alert("Preencha o motivo e a data inicial.");
    addBlockedPeriod({ startDate: periodForm.startDate, endDate: periodForm.endDate || periodForm.startDate, reason: periodForm.reason });
    setPeriodForm({ startDate: '', endDate: '', reason: '' });
  };

  const getReservedCount = (productName) => {
    let count = 0;
    pendingOrders.forEach(order => { if(order.items) order.items.forEach(item => { if (item.name === productName) count += item.quantity; }); });
    return count;
  };

  const handleToggleVisibility = async (product) => updateProduct(product.id, { visible: !product.visible });
  const handleDelete = async (id) => { if (window.confirm("Excluir?")) await deleteProduct(id); };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div><h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Store /> Loja & Catálogo</h1></div>
        {activeTab === 'products' && <Button onClick={() => handleOpenModal()}><Plus size={20} /> Novo Produto</Button>}
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('products')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'products' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Package size={18} className="inline mr-2"/> Produtos</button>
        <button onClick={() => setActiveTab('calendar')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'calendar' ? 'text-red-500 border-b-2 border-red-500' : 'text-gray-500'}`}><CalendarOff size={18} className="inline mr-2"/> Bloqueios (Folgas)</button>
      </div>

      {loading ? <p className="text-center py-10 animate-pulse">Carregando...</p> : (
        <>
          {activeTab === 'products' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map(product => {
                const reserved = getReservedCount(product.name);
                const totalStock = product.stock || 0;
                const available = Math.max(0, totalStock - reserved);

                return (
                  <Card key={product.id} className={`flex flex-col transition-all ${!product.visible && 'opacity-50 grayscale'} overflow-hidden p-0`}>
                    {totalStock > 0 && (
                      <div className="bg-gray-100 dark:bg-gray-800 p-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <Target size={16} className="text-brand-dark" />
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                            {product.nextBatchDate ? product.nextBatchDate.split('-').reverse().join('/') : 'Estoque'}
                          </span>
                        </div>
                        <div className="flex gap-3 text-xs">
                          <span className="font-bold text-gray-500">Total: {totalStock}</span>
                          <span className="font-bold text-blue-500">Reserv.: {reserved}</span>
                          <span className={`font-black ${available <= 0 ? 'text-red-500' : 'text-green-500'}`}>Livre: {available}</span>
                        </div>
                      </div>
                    )}
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-lg text-gray-800 dark:text-white">{product.name}</h3>
                        <span className="text-xs bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded-full uppercase font-bold text-gray-600 dark:text-gray-300">{product.type}</span>
                      </div>
                      <p className="text-sm text-gray-500 mb-4 flex-1">{product.description}</p>
                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                        <span className="font-black text-brand-dark dark:text-brand-light">R$ {Number(product.price).toFixed(2).replace('.', ',')}</span>
                        <div className="flex gap-2">
                          <button onClick={() => handleToggleVisibility(product)} className="p-2 text-gray-500">{product.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                          <button onClick={() => handleOpenModal(product)} className="p-2 text-blue-500"><Edit size={18} /></button>
                          <button onClick={() => handleDelete(product.id)} className="p-2 text-red-500"><Trash2 size={18} /></button>
                        </div>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1 flex flex-col gap-4 h-max">
                <div><h2 className="text-lg font-bold flex items-center gap-2 mb-1"><CalendarOff className="text-red-500"/> Adicionar Bloqueio</h2></div>
                <Input label="Motivo (Ex: Férias Coletivas)" value={periodForm.reason} onChange={e => setPeriodForm({...periodForm, reason: e.target.value})} />
                <div className="flex gap-2">
                  <div className="flex-1"><Input type="date" label="A partir do dia" value={periodForm.startDate} onChange={e => setPeriodForm({...periodForm, startDate: e.target.value})} /></div>
                  <div className="flex-1"><Input type="date" label="Até o dia (Opcional)" value={periodForm.endDate} onChange={e => setPeriodForm({...periodForm, endDate: e.target.value})} min={periodForm.startDate} /></div>
                </div>
                <Button onClick={handleAddPeriod} className="bg-red-500 hover:bg-red-600 mt-2">Bloquear Agenda</Button>
              </Card>

              <div className="lg:col-span-2 flex flex-col gap-3">
                <h2 className="text-lg font-bold mb-2 text-gray-800 dark:text-white">Períodos Indisponíveis Ativos</h2>
                {blockedDates.length === 0 ? <p className="text-gray-400">Nenhum bloqueio cadastrado.</p> : blockedDates.sort((a,b) => a.startDate.localeCompare(b.startDate)).map(period => (
                  <div key={period.id} className="flex justify-between items-center bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-200 dark:border-red-800/50">
                    <div className="flex flex-col">
                      <span className="font-bold text-red-700 dark:text-red-400">{period.reason}</span>
                      <span className="text-sm font-bold text-gray-600 dark:text-gray-400 flex items-center gap-2 mt-1">
                        {period.startDate.split('-').reverse().join('/')} 
                        {period.startDate !== period.endDate && <><ArrowRight size={14}/> {period.endDate.split('-').reverse().join('/')}</>}
                      </span>
                    </div>
                    <button onClick={() => removeBlockedPeriod(period.id)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg"><Trash2 size={20}/></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Produto" : "Novo Produto"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Nome do Produto" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Descrição</label>
            <textarea required className="p-2 border rounded-lg bg-white dark:bg-gray-800" rows={2} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input required type="text" label="Preço (R$)" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
            <Input required type="number" label="Peso Padrão (g)" placeholder="Ex: 80" value={formData.weight} onChange={e => setFormData({...formData, weight: e.target.value})} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold">Tipo</label>
            <select className="p-2 border rounded-lg bg-white dark:bg-gray-800" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
              <option value="individual">Individual</option>
              <option value="combo">Combo</option>
            </select>
          </div>
          <label className="flex items-center gap-2 mt-2 cursor-pointer border-b pb-4"><input type="checkbox" checked={formData.visible} onChange={e => setFormData({...formData, visible: e.target.checked})} className="w-5 h-5 text-brand rounded" /><span className="font-bold">Exibir na loja online</span></label>
          <div className="bg-brand/10 p-4 rounded-xl border border-brand/20">
            <h4 className="font-black text-brand-dark mb-2">Ficha Técnica</h4>
            <select className="w-full p-2 border rounded-lg bg-white dark:bg-gray-800 mb-3" onChange={addRecipeItem} value=""><option value="" disabled>Adicionar composição...</option><optgroup label="Massas Bases">{baseRecipes.map(r => <option key={r.id} value={`baseRecipe|${r.id}`}>{r.name}</option>)}</optgroup><optgroup label="Ingredientes Individuais">{ingredients.map(i => <option key={i.id} value={`ingredient|${i.id}`}>{i.name}</option>)}</optgroup></select>
            {formData.recipeItems.map((item, index) => {
              const name = item.type === 'baseRecipe' ? baseRecipes.find(r => r.id === item.id)?.name : ingredients.find(i => i.id === item.id)?.name;
              return (
                <div key={index} className="flex justify-between items-center gap-2 mb-2 bg-white dark:bg-gray-900 p-2 rounded">
                  <span className="text-sm font-bold w-1/2 truncate">{name}</span>
                  <Input type="number" placeholder="g" value={item.amount} onChange={e => { const newItems = [...formData.recipeItems]; newItems[index].amount = Number(e.target.value); setFormData({...formData, recipeItems: newItems}); }} />
                  <button type="button" onClick={() => setFormData({...formData, recipeItems: formData.recipeItems.filter((_, i) => i !== index)})} className="text-red-500"><Trash2 size={16}/></button>
                </div>
              )
            })}
          </div>
          <Button type="submit" className="mt-2" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar Cookie'}</Button>
        </form>
      </Modal>
    </div>
  );
};
