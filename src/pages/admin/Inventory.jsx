import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Beaker, Apple, AlertTriangle } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { useOperations } from '../../hooks/useOperations'; 
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Inventory = () => {
  const { ingredients, baseRecipes, loading, fetchInventory, saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost } = useInventory();
  const { pendingOrders, fetchPendingOrders } = useOperations(); 
  
  const [activeTab, setActiveTab] = useState('ingredients');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  const [ingForm, setIngForm] = useState({ name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
  const [recipeForm, setRecipeForm] = useState({ name: '', yieldAmount: '', ingredients: [] });

  useEffect(() => { 
    fetchInventory(); 
    fetchPendingOrders(); 
  }, [fetchInventory, fetchPendingOrders]);

  const openModal = (item = null) => {
    if (activeTab === 'ingredients') setIngForm(item ? { ...item } : { name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
    else setRecipeForm(item ? { ...item, ingredients: item.ingredients || [] } : { name: '', yieldAmount: '', ingredients: [] });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeTab === 'ingredients') {
      await saveIngredient(editingItem?.id, { 
        ...ingForm, 
        packagePrice: Number(String(ingForm.packagePrice).replace(',', '.')), 
        packageSize: Number(ingForm.packageSize), 
        currentStock: Number(ingForm.currentStock) 
      });
    } else {
      await saveBaseRecipe(editingItem?.id, { 
        ...recipeForm, 
        yieldAmount: Number(recipeForm.yieldAmount) 
      });
    }
    setIsModalOpen(false);
  };

  const addRecipeItem = (e) => {
    const value = e.target.value;
    if (!value) return;
    const [type, id] = value.split('|'); 
    const exists = recipeForm.ingredients.find(i => i.id === id);
    if (!exists) setRecipeForm({ ...recipeForm, ingredients: [...recipeForm.ingredients, { id, type, amount: 0 }] });
    e.target.value = ""; 
  };
  
  const updateRecipeIngredientAmount = (id, amount) => setRecipeForm({ ...recipeForm, ingredients: recipeForm.ingredients.map(i => i.id === id ? { ...i, amount: Number(amount) } : i) });

  // MATEMÁTICA DO RESUMO DA FILA (O que falta comprar pra produzir os pendentes)
  const getIngredientDemand = () => {
    const demandMap = {}; 
    pendingOrders.forEach(order => {
      if (order.items) {
        order.items.forEach(item => {
          // Aqui eu evitei chamar o hook 'useCatalog' inteiro só pra pegar a receita do produto.
          // Se o produto não tiver a receita amarrada nele na hora da venda, o demand fica 0.
          // O ideal é a lógica de demanda ficar lá na Calculadora mesmo, mas mantive aqui para a sua tabela.
          if (item.recipeItems) {
            const processItems = (items, mult) => {
              items.forEach(ri => {
                if (ri.type === 'ingredient') {
                  if(!demandMap[ri.id]) demandMap[ri.id] = 0;
                  demandMap[ri.id] += ri.amount * mult;
                } else if (ri.type === 'baseRecipe') {
                  const baseRec = baseRecipes.find(b => b.id === ri.id);
                  if (baseRec && baseRec.ingredients) {
                    processItems(baseRec.ingredients, (ri.amount / baseRec.yieldAmount) * mult);
                  }
                }
              });
            };
            processItems(item.recipeItems, item.quantity);
          }
        });
      }
    });
    return demandMap;
  };

  const currentDemand = getIngredientDemand();

  return (
    <div className="flex flex-col gap-6">
      
      {/* CABEÇALHO */}
      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <PackageSearch /> Gestão de Estoque
          </h1>
          <p className="text-sm text-gray-500">Cadastre insumos e massas base.</p>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setActiveTab('ingredients')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'ingredients' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Apple size={18} /> Insumos & Compras</button>
          <button onClick={() => setActiveTab('recipes')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'recipes' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Beaker size={18} /> Massas (Receitas Base)</button>
        </div>
        <Button onClick={() => openModal()} className="h-9 text-sm shrink-0 mb-1"><Plus size={16} className="mr-1"/> {activeTab === 'ingredients' ? 'Novo Insumo' : 'Nova Receita'}</Button>
      </div>

      {/* CONTEÚDO PRINCIPAL (TABELAS) */}
      <div className="mt-2">
        {loading ? <p className="text-gray-500 animate-pulse">Carregando...</p> : (
          <div className="flex flex-col gap-4">
            
            {activeTab === 'ingredients' && (
              <Card className="p-0 overflow-hidden shadow-sm border-gray-200 dark:border-gray-700">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                        <th className="p-4 font-bold">Insumo</th>
                        <th className="p-4 font-bold">Pacote (R$)</th>
                        <th className="p-4 font-bold">Na Despensa</th>
                        <th className="p-4 font-bold">Status</th>
                        <th className="p-4 font-bold text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {ingredients.map(ing => {
                        const requiredGrams = Math.ceil(currentDemand[ing.id] || 0);
                        const isCritical = requiredGrams > 0 && ing.currentStock < requiredGrams;
                        const toBuy = isCritical ? Math.ceil((requiredGrams - ing.currentStock) / ing.packageSize) : 0;

                        return (
                          <tr key={ing.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                            <td className="p-4 font-bold text-gray-800 dark:text-white flex items-center gap-2">
                              {ing.name} 
                              {ing.hasWaste && <span className="bg-red-100 text-red-600 text-[9px] px-1.5 py-0.5 rounded font-black" title="2% Quebra">2%</span>}
                            </td>
                            <td className="p-4 text-sm text-gray-600 dark:text-gray-400">R$ {ing.packagePrice.toFixed(2)} <span className="text-xs">/{ing.packageSize}g</span></td>
                            <td className={`p-4 font-black ${ing.currentStock <= 0 ? 'text-red-500' : 'text-brand-dark'}`}>{ing.currentStock}g</td>
                            <td className="p-4">
                              {isCritical ? (
                                <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold whitespace-nowrap">
                                  <AlertTriangle size={12}/> Comprar {toBuy}x
                                </span>
                              ) : (
                                <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">OK</span>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="flex gap-2 justify-center">
                                <button onClick={() => openModal(ing)} className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded text-blue-500 hover:bg-blue-100"><Edit size={16}/></button>
                                <button onClick={() => deleteIngredient(ing.id)} className="p-1.5 bg-red-50 dark:bg-red-900/20 rounded text-red-500 hover:bg-red-100"><Trash2 size={16}/></button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {activeTab === 'recipes' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {baseRecipes.map(rec => {
                  const cost = calculateRecipeCost(rec.ingredients);
                  return (
                    <Card key={rec.id} className="border-l-4 border-blue-500">
                      <h3 className="font-bold text-lg mb-2 text-gray-800 dark:text-white">{rec.name}</h3>
                      <p className="text-sm text-gray-500 font-bold mb-1">Rende: {rec.yieldAmount}g</p>
                      <p className="text-xs text-gray-400">Custo Total: R$ {cost.toFixed(2)}</p>
                      <div className="flex justify-end mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                        <button onClick={() => openModal(rec)} className="flex items-center gap-1 p-2 text-blue-500 text-xs font-bold bg-blue-50 dark:bg-blue-900/20 rounded hover:bg-blue-100 transition-colors"><Edit size={14}/> Editar Massa</button>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL DE CRIAÇÃO */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={activeTab === 'ingredients' ? 'Ficha de Insumo' : 'Ficha da Receita'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {activeTab === 'ingredients' ? (
            <>
              <Input required label="Nome" placeholder="Ex: Farinha de Trigo" value={ingForm.name} onChange={e => setIngForm({...ingForm, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <Input required label="Preço Pacote (R$)" placeholder="Ex: 5,50" value={ingForm.packagePrice} onChange={e => setIngForm({...ingForm, packagePrice: e.target.value})} />
                <Input required label="Tamanho (g/ml)" type="number" placeholder="Ex: 1000" value={ingForm.packageSize} onChange={e => setIngForm({...ingForm, packageSize: e.target.value})} />
              </div>
              <Input required label="Estoque Atual na Despensa (g/ml)" type="number" value={ingForm.currentStock} onChange={e => setIngForm({...ingForm, currentStock: e.target.value})} />
              <label className="flex items-center gap-2 mt-2 font-bold text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
                <input type="checkbox" checked={ingForm.hasWaste} onChange={e => setIngForm({...ingForm, hasWaste: e.target.checked})} className="w-4 h-4 text-brand rounded focus:ring-brand" />
                Considerar 2% de desperdício na hora do cálculo?
              </label>
            </>
          ) : (
            <>
              <Input required label="Nome da Massa (Receita Base)" placeholder="Ex: Massa de Chocolate" value={recipeForm.name} onChange={e => setRecipeForm({...recipeForm, name: e.target.value})} />
              <Input required label="Rendimento (g)" type="number" placeholder="Quantas gramas no total essa mistura dá?" value={recipeForm.yieldAmount} onChange={e => setRecipeForm({...recipeForm, yieldAmount: e.target.value})} />
              
              <div className="border border-gray-200 dark:border-gray-700 p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                <label className="text-sm font-black mb-3 block text-brand-dark">Adicionar Componente à Receita</label>
                
                <select className="w-full p-3 border rounded-lg mb-4 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-brand" onChange={addRecipeItem} value="">
                  <option value="" disabled>Selecione para adicionar à lista...</option>
                  <optgroup label="Outras Massas (Para mesclar)">
                    {baseRecipes.map(r => <option key={r.id} value={`baseRecipe|${r.id}`}>{r.name}</option>)}
                  </optgroup>
                  <optgroup label="Ingredientes Individuais">
                    {ingredients.map(i => <option key={i.id} value={`ingredient|${i.id}`}>{i.name}</option>)}
                  </optgroup>
                </select>

                {recipeForm.ingredients.length === 0 ? <p className="text-xs text-gray-400 italic">Nenhum componente adicionado.</p> : 
                  recipeForm.ingredients.map(req => {
                    const name = req.type === 'baseRecipe' ? baseRecipes.find(r => r.id === req.id)?.name : ingredients.find(i => i.id === req.id)?.name;
                    return (
                      <div key={req.id} className="flex justify-between items-center gap-2 mb-2 bg-white dark:bg-gray-900 p-2 rounded-lg border border-gray-100 dark:border-gray-700 shadow-sm">
                        <span className="text-sm font-bold w-1/2 truncate dark:text-gray-200">{name}</span>
                        <div className="flex items-center gap-2">
                          <Input type="number" placeholder="g" value={req.amount} onChange={e => updateRecipeIngredientAmount(req.id, e.target.value)} className="w-20 text-center" />
                          <button type="button" onClick={() => setRecipeForm({...recipeForm, ingredients: recipeForm.ingredients.filter(i => i.id !== req.id)})} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    )
                  })
                }
              </div>
              <div className="text-right font-black text-brand-dark text-lg">Custo: R$ {calculateRecipeCost(recipeForm.ingredients).toFixed(2)}</div>
            </>
          )}
          <Button type="submit" className="mt-4">Salvar Ficha</Button>
        </form>
      </Modal>
    </div>
  );
};
