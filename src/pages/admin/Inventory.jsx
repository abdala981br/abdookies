import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Beaker, Apple } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Inventory = () => {
  const { ingredients, baseRecipes, loading, fetchInventory, saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost } = useInventory();
  
  const [activeTab, setActiveTab] = useState('ingredients');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Estado para Ingredientes
  const [ingForm, setIngForm] = useState({ name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
  
  // Estado para Receitas Base
  const [recipeForm, setRecipeForm] = useState({ name: '', yieldAmount: '', ingredients: [] });

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const openModal = (item = null) => {
    if (activeTab === 'ingredients') {
      setIngForm(item ? { ...item } : { name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
    } else {
      setRecipeForm(item ? { ...item } : { name: '', yieldAmount: '', ingredients: [] });
    }
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeTab === 'ingredients') {
      const data = {
        name: ingForm.name,
        packagePrice: Number(String(ingForm.packagePrice).replace(',', '.')),
        packageSize: Number(ingForm.packageSize),
        currentStock: Number(ingForm.currentStock),
        hasWaste: ingForm.hasWaste
      };
      await saveIngredient(editingItem?.id, data);
    } else {
      const data = {
        name: recipeForm.name,
        yieldAmount: Number(recipeForm.yieldAmount), // Rendimento em gramas
        ingredients: recipeForm.ingredients // Array de {ingredientId, amount}
      };
      await saveBaseRecipe(editingItem?.id, data);
    }
    setIsModalOpen(false);
  };

  // Funções para montar a Receita
  const addIngredientToRecipe = (ingredientId) => {
    if (!ingredientId || recipeForm.ingredients.find(i => i.ingredientId === ingredientId)) return;
    setRecipeForm({ ...recipeForm, ingredients: [...recipeForm.ingredients, { ingredientId, amount: 0 }] });
  };

  const updateRecipeIngredientAmount = (id, amount) => {
    const updated = recipeForm.ingredients.map(i => i.ingredientId === id ? { ...i, amount: Number(amount) } : i);
    setRecipeForm({ ...recipeForm, ingredients: updated });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <PackageSearch /> Estoque & Produção
          </h1>
          <p className="text-gray-500 text-sm">Gerencie insumos e cadastre as receitas brutas (Massas).</p>
        </div>
        <Button onClick={() => openModal()}><Plus size={20} /> {activeTab === 'ingredients' ? 'Novo Insumo' : 'Nova Receita'}</Button>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('ingredients')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'ingredients' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}>
          <Apple size={18} /> Insumos / Ingredientes
        </button>
        <button onClick={() => setActiveTab('recipes')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'recipes' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>
          <Beaker size={18} /> Receitas Mães (Massas)
        </button>
      </div>

      {loading ? <p>Carregando...</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* ABA 1: INGREDIENTES */}
          {activeTab === 'ingredients' && ingredients.map(ing => (
            <Card key={ing.id} className="relative">
              {ing.hasWaste && <span className="absolute top-2 right-2 bg-red-100 text-red-600 text-[10px] px-2 py-1 rounded font-bold">2% Desperdício</span>}
              <h3 className="font-bold text-lg mb-2">{ing.name}</h3>
              <p className="text-sm text-gray-500">Pacote: {ing.packageSize}g (R$ {Number(ing.packagePrice).toFixed(2)})</p>
              <p className="text-sm font-bold mt-2">Estoque: {ing.currentStock}g</p>
              <div className="flex gap-2 mt-4">
                <button onClick={() => openModal(ing)} className="text-blue-500"><Edit size={18}/></button>
                <button onClick={() => deleteIngredient(ing.id)} className="text-red-500"><Trash2 size={18}/></button>
              </div>
            </Card>
          ))}

          {/* ABA 2: RECEITAS BASE */}
          {activeTab === 'recipes' && baseRecipes.map(rec => {
            const cost = calculateRecipeCost(rec.ingredients);
            const costPerGram = cost / rec.yieldAmount;
            return (
              <Card key={rec.id} className="border-l-4 border-blue-500">
                <h3 className="font-bold text-lg mb-2">{rec.name}</h3>
                <p className="text-sm text-gray-500">Rendimento Total: {rec.yieldAmount}g</p>
                <p className="text-sm font-bold text-brand-dark mt-2">Custo Total: R$ {cost.toFixed(2)}</p>
                <p className="text-xs text-gray-400">R$ {costPerGram.toFixed(3)} por grama</p>
                <div className="flex gap-2 mt-4 border-t pt-2">
                  <button onClick={() => openModal(rec)} className="text-blue-500"><Edit size={18}/></button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* MODAIS */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={activeTab === 'ingredients' ? 'Ingrediente' : 'Receita Base'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {/* Form de Ingrediente */}
          {activeTab === 'ingredients' ? (
            <>
              <Input required label="Nome" value={ingForm.name} onChange={e => setIngForm({...ingForm, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <Input required label="Preço Pacote (R$)" value={ingForm.packagePrice} onChange={e => setIngForm({...ingForm, packagePrice: e.target.value})} />
                <Input required label="Tamanho (g/ml)" type="number" value={ingForm.packageSize} onChange={e => setIngForm({...ingForm, packageSize: e.target.value})} />
              </div>
              <Input required label="Estoque Atual" type="number" value={ingForm.currentStock} onChange={e => setIngForm({...ingForm, currentStock: e.target.value})} />
              <label className="flex items-center gap-2 cursor-pointer mt-2">
                <input type="checkbox" checked={ingForm.hasWaste} onChange={e => setIngForm({...ingForm, hasWaste: e.target.checked})} className="text-brand focus:ring-brand" />
                Aplicar taxa de desperdício (2%)
              </label>
            </>
          ) : (
            
            /* Form de Receita Mãe */
            <>
              <Input required label="Nome da Massa/Receita" value={recipeForm.name} onChange={e => setRecipeForm({...recipeForm, name: e.target.value})} />
              <Input required label="Rendimento Total (Quantas gramas de massa isso gera?)" type="number" value={recipeForm.yieldAmount} onChange={e => setRecipeForm({...recipeForm, yieldAmount: e.target.value})} />
              
              <div className="border p-3 rounded bg-gray-50 dark:bg-gray-800">
                <label className="text-sm font-bold mb-2 block">Adicionar Ingrediente à Receita</label>
                <select className="w-full p-2 border rounded mb-3" onChange={(e) => addIngredientToRecipe(e.target.value)} defaultValue="">
                  <option value="" disabled>Selecione um ingrediente...</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>

                {recipeForm.ingredients.map(req => {
                  const ingName = ingredients.find(i => i.id === req.ingredientId)?.name;
                  return (
                    <div key={req.ingredientId} className="flex justify-between items-center gap-2 mb-2">
                      <span className="text-sm font-bold w-1/2">{ingName}</span>
                      <Input type="number" placeholder="Quantas gramas usa?" value={req.amount} onChange={e => updateRecipeIngredientAmount(req.ingredientId, e.target.value)} />
                      <button type="button" onClick={() => setRecipeForm({...recipeForm, ingredients: recipeForm.ingredients.filter(i => i.ingredientId !== req.ingredientId)})} className="text-red-500"><Trash2 size={18}/></button>
                    </div>
                  )
                })}
              </div>
              
              <div className="text-right font-black text-brand-dark">
                Custo da Receita: R$ {calculateRecipeCost(recipeForm.ingredients).toFixed(2)}
              </div>
            </>
          )}

          <Button type="submit" className="mt-4">Salvar</Button>
        </form>
      </Modal>
    </div>
  );
};
