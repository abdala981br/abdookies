import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Calculator, ShoppingCart } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Inventory = () => {
  const { 
    ingredients, loading, fetchInventory, addIngredient, updateIngredient, 
    deleteIngredient, calculateBaseRecipeCost, simulateProduction 
  } = useInventory();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Estados do Simulador
  const [batches, setBatches] = useState(1);
  const [applyWaste, setApplyWaste] = useState(true);
  
  const [formData, setFormData] = useState({
    name: '', packagePrice: '', packageSize: '', usagePerRecipe: '', currentStock: ''
  });

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleOpenModal = (ing = null) => {
    if (ing) {
      setFormData({ ...ing });
      setEditingId(ing.id);
    } else {
      setFormData({ name: '', packagePrice: '', packageSize: '', usagePerRecipe: '', currentStock: '' });
      setEditingId(null);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const dataToSave = {
      name: formData.name,
      packagePrice: Number(String(formData.packagePrice).replace(',', '.')),
      packageSize: Number(formData.packageSize),
      usagePerRecipe: Number(formData.usagePerRecipe),
      currentStock: Number(formData.currentStock)
    };
    
    if (editingId) await updateIngredient(editingId, dataToSave);
    else await addIngredient(dataToSave);
    
    setIsModalOpen(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Excluir este ingrediente?")) await deleteIngredient(id);
  };

  const { shoppingList, totalMarketCost } = simulateProduction(batches);
  const recipeCost = calculateBaseRecipeCost(applyWaste);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <PackageSearch /> Estoque & Produção
          </h1>
          <p className="text-gray-500 text-sm">Gerencie insumos e simule custos.</p>
        </div>
        <Button onClick={() => handleOpenModal()}><Plus size={20} /> Novo Insumo</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUNA ESQUERDA: LISTA DE INGREDIENTES */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-700 dark:text-gray-300">Meus Ingredientes</h2>
          {loading ? <p>Carregando...</p> : ingredients.map(ing => (
            <Card key={ing.id} className="flex justify-between items-center p-4">
              <div>
                <h3 className="font-bold text-gray-800 dark:text-white">{ing.name}</h3>
                <p className="text-xs text-gray-500">
                  Pacote: {ing.packageSize}g por R$ {Number(ing.packagePrice).toFixed(2)} | Uso: {ing.usagePerRecipe}g/receita
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-xs text-gray-500">Estoque Atual</p>
                  <p className={`font-black ${ing.currentStock < ing.usagePerRecipe ? 'text-red-500' : 'text-green-500'}`}>
                    {ing.currentStock}g
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleOpenModal(ing)} className="text-blue-500 hover:text-blue-700"><Edit size={18} /></button>
                  <button onClick={() => handleDelete(ing.id)} className="text-red-500 hover:text-red-700"><Trash2 size={18} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* COLUNA DIREITA: SIMULADOR E CUSTOS */}
        <div className="flex flex-col gap-6">
          <Card className="bg-brand/10 border-brand/20">
            <h2 className="text-lg font-bold text-brand-dark flex items-center gap-2 mb-4">
              <Calculator size={20} /> Custo da Receita Base
            </h2>
            <div className="text-3xl font-black text-gray-800 dark:text-white mb-2">
              R$ {recipeCost.toFixed(2)}
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
              <input type="checkbox" checked={applyWaste} onChange={e => setApplyWaste(e.target.checked)} className="rounded text-brand" />
              Aplicar 2% de taxa de desperdício
            </label>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4">
              <ShoppingCart size={20} /> Simulador de Compras
            </h2>
            <div className="flex flex-col gap-4">
              <Input type="number" label="Quantas receitas vai produzir?" value={batches} onChange={e => setBatches(Number(e.target.value) || 0)} min="1" />
              
              {shoppingList.length > 0 ? (
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg mt-2">
                  <h3 className="font-bold text-red-700 dark:text-red-400 mb-2">Falta no estoque:</h3>
                  <ul className="text-sm text-red-600 dark:text-red-300 space-y-1 mb-4">
                    {shoppingList.map((item, i) => (
                      <li key={i}>• Comprar {item.packagesToBuy}x {item.name}</li>
                    ))}
                  </ul>
                  <div className="border-t border-red-200 dark:border-red-800 pt-2 flex justify-between font-bold text-red-700 dark:text-red-400">
                    <span>Custo no Mercado:</span>
                    <span>R$ {totalMarketCost.toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg mt-2 text-green-700 dark:text-green-400 text-sm font-bold text-center">
                  Estoque suficiente para produzir! ✅
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* MODAL DE INGREDIENTE */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Insumo" : "Novo Insumo"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Nome do Ingrediente" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: Manteiga Integral" />
          <div className="grid grid-cols-2 gap-4">
            <Input required type="text" label="Preço do Pacote (R$)" value={formData.packagePrice} onChange={e => setFormData({...formData, packagePrice: e.target.value})} placeholder="Ex: 12,50" />
            <Input required type="number" label="Tamanho do Pacote (g ou ml)" value={formData.packageSize} onChange={e => setFormData({...formData, packageSize: e.target.value})} placeholder="Ex: 200" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input required type="number" label="Uso por Receita (g ou ml)" value={formData.usagePerRecipe} onChange={e => setFormData({...formData, usagePerRecipe: e.target.value})} placeholder="Ex: 50" />
            <Input required type="number" label="Estoque Atual (g ou ml)" value={formData.currentStock} onChange={e => setFormData({...formData, currentStock: e.target.value})} placeholder="Ex: 1000" />
          </div>
          <Button type="submit" className="mt-4">Salvar Ingrediente</Button>
        </form>
      </Modal>
    </div>
  );
};
