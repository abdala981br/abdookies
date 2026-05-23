import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Beaker, Apple, Calculator, CalendarClock, X } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { useCatalog } from '../../hooks/useCatalog';
import { useOperations } from '../../hooks/useOperations'; 
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Inventory = () => {
  const { ingredients, baseRecipes, loading, fetchInventory, saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost, deductIngredientsForBatch } = useInventory();
  const { products, fetchProducts, batchUpdateStock } = useCatalog();
  const { pendingOrders, fetchPendingOrders } = useOperations(); 
  
  const [activeTab, setActiveTab] = useState('ingredients');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  const [ingForm, setIngForm] = useState({ name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
  const [recipeForm, setRecipeForm] = useState({ name: '', yieldAmount: '', ingredients: [] });

  // ESTADOS DA CALCULADORA DE FORNADAS
  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [calcRecipeId, setCalcRecipeId] = useState('');
  const [calcMultiplier, setCalcMultiplier] = useState(1);
  const [calcDate, setCalcDate] = useState(new Date().toISOString().split('T')[0]);
  const [allocations, setAllocations] = useState([]); 

  useEffect(() => { fetchInventory(); fetchProducts(); fetchPendingOrders(); }, [fetchInventory, fetchProducts, fetchPendingOrders]);

  const openModal = (item = null) => {
    if (activeTab === 'ingredients') setIngForm(item ? { ...item } : { name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
    else setRecipeForm(item ? { ...item, ingredients: item.ingredients || [] } : { name: '', yieldAmount: '', ingredients: [] });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeTab === 'ingredients') await saveIngredient(editingItem?.id, { ...ingForm, packagePrice: Number(String(ingForm.packagePrice).replace(',', '.')), packageSize: Number(ingForm.packageSize), currentStock: Number(ingForm.currentStock) });
    else await saveBaseRecipe(editingItem?.id, { ...recipeForm, yieldAmount: Number(recipeForm.yieldAmount) });
    setIsModalOpen(false);
  };

  const addRecipeItem = (e) => {
    const value = e.target.value;
    if (!value) return;
    const [type, id] = value.split('|'); 
    const exists = recipeForm.ingredients.find(i => i.id === id);
    if (!exists) setRecipeForm({ ...recipeForm, ingredients: [...recipeForm.ingredients, { id, type, amount: 0 }] });
  };
  
  const updateRecipeItemAmount = (id, amount) => setRecipeForm({ ...recipeForm, ingredients: recipeForm.ingredients.map(i => i.id === id ? { ...i, amount: Number(amount) } : i) });

  // ====================================================================================
  // MATEMÁTICA DA CALCULADORA DE FORNADAS
  // ====================================================================================
  const selectedRecipe = baseRecipes.find(r => r.id === calcRecipeId);
  const totalDoughAvailable = selectedRecipe ? selectedRecipe.yieldAmount * calcMultiplier : 0;
  const totalDoughUsed = allocations.reduce((acc, alloc) => acc + (alloc.weight * alloc.qty), 0);
  const leftoverDough = totalDoughAvailable - totalDoughUsed;

  const addAllocation = () => setAllocations([...allocations, { productId: '', weight: 80, qty: 0 }]);
  const updateAllocation = (index, field, value) => { const newAlloc = [...allocations]; newAlloc[index][field] = value; setAllocations(newAlloc); };
  const removeAllocation = (index) => setAllocations(allocations.filter((_, i) => i !== index));

  const handleLaunchBatch = async () => {
    if (leftoverDough < 0) return alert("Você está usando mais massa do que a receita produz!");
    if(!window.confirm(`Você vai assar e enviar os cookies para a vitrine no dia ${calcDate.split('-').reverse().join('/')}. Os ingredientes serão descontados do seu estoque físico. Confirmar?`)) return;

    // A função baixa tudo (incluindo receitas dentro de receitas)
    const deductSuccess = await deductIngredientsForBatch(selectedRecipe.ingredients, calcMultiplier);
    if(!deductSuccess) return alert("Erro ao baixar insumos.");

    const validAllocations = allocations.filter(a => a.productId && a.qty > 0);
    const updates = validAllocations.map(alloc => {
      const prod = products.find(p => p.id === alloc.productId);
      return { productId: alloc.productId, newStock: (prod.stock || 0) + Number(alloc.qty), date: calcDate };
    });

    const success = await batchUpdateStock(updates);
    if (success) { alert("Fornada Injetada! Estoque Atualizado!"); setAllocations([]); setCalcRecipeId(''); setIsCalcOpen(false); }
  };

  // ====================================================================================
  // MATEMÁTICA DO RESUMO DA FILA (O que você precisa comprar pra atender os pedidos)
  // ====================================================================================
  const getIngredientDemand = () => {
    const demandMap = {}; 
    pendingOrders.forEach(order => {
      if (order.items) {
        order.items.forEach(item => {
          const product = products.find(p => p.name === item.name);
          if (product && product.recipeItems) {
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
            processItems(product.recipeItems, item.quantity);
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <PackageSearch /> Estoque & PCP
          </h1>
        </div>
        <Button onClick={() => setIsCalcOpen(true)} className="bg-orange-500 hover:bg-orange-600 text-white shadow-lg">
          <Calculator size={20} className="mr-2"/> Calculadora de Produção
        </Button>
      </div>

      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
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
                        <th className="p-4 font-bold">Na Despensa</th>
                        <th className="p-4 font-bold">Exigido (Fila)</th>
                        <th className="p-4 font-bold">Status</th>
                        <th className="p-4 font-bold text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {ingredients.map(ing => {
                        const requiredGrams = Math.ceil(currentDemand[ing.id] || 0);
                        const isCritical = ing.currentStock < requiredGrams;
                        const toBuy = isCritical ? Math.ceil((requiredGrams - ing.currentStock) / ing.packageSize) : 0;

                        return (
                          <tr key={ing.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                            <td className="p-4 font-bold text-gray-800 dark:text-white flex items-center gap-2">
                              {ing.name} 
                              {ing.hasWaste && <span className="bg-red-100 text-red-600 text-[9px] px-1.5 py-0.5 rounded font-black" title="2% Quebra">2%</span>}
                            </td>
                            <td className={`p-4 font-black ${ing.currentStock <= 0 ? 'text-red-500' : 'text-brand-dark'}`}>{ing.currentStock}g</td>
                            <td className="p-4 text-sm font-bold text-gray-500">{requiredGrams}g</td>
                            <td className="p-4">
                              {isCritical ? (
                                <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold whitespace-nowrap">
                                  COMPRAR {toBuy}x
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

      {/* A CALCULADORA DE PCP (GAVETA DESLIZANTE) */}
      {isCalcOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4 transition-all">
          <div className="bg-white dark:bg-gray-900 w-full max-w-2xl h-full md:rounded-2xl shadow-2xl flex flex-col animate-in slide-in-from-right">
            
            <div className="p-4 flex justify-between items-center border-b dark:border-gray-800 bg-orange-50 dark:bg-orange-900/10 md:rounded-t-2xl shrink-0">
              <h2 className="text-lg font-black text-orange-600 flex items-center gap-2"><Calculator /> Calculadora de Fornadas</h2>
              <button onClick={() => setIsCalcOpen(false)} className="p-2 bg-white dark:bg-gray-800 rounded-full hover:bg-gray-100"><X size={20}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Qual Massa Base vai bater?</label>
                  <select className="p-3 border rounded-lg bg-white dark:bg-gray-900 text-gray-800 dark:text-white outline-none" value={calcRecipeId} onChange={e => setCalcRecipeId(e.target.value)}>
                    <option value="">Selecione uma receita...</option>
                    {baseRecipes.map(r => <option key={r.id} value={r.id}>{r.name} (Rende {r.yieldAmount}g)</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Qtd Receitas</label>
                  <input type="number" min="0.5" step="0.5" className="p-3 border rounded-lg bg-white dark:bg-gray-900 text-gray-800 dark:text-white outline-none font-black text-center" value={calcMultiplier} onChange={e => setCalcMultiplier(Number(e.target.value))} />
                </div>
              </div>

              {selectedRecipe ? (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-800 dark:text-white">O que você vai produzir com ela?</h3>
                    <Button onClick={addAllocation} className="bg-blue-600 hover:bg-blue-700 py-1 text-sm"><Plus size={16}/> Add Cookie</Button>
                  </div>
                  {allocations.map((alloc, i) => (
                    <div key={i} className="flex flex-col md:flex-row gap-2 mb-3 bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg items-center border dark:border-gray-700 shadow-sm">
                      
                      <select className="flex-1 w-full p-2 border rounded-lg bg-white dark:bg-gray-900 text-sm font-bold text-gray-800 dark:text-white" value={alloc.productId} onChange={e => {
                        const prod = products.find(p => p.id === e.target.value);
                        updateAllocation(i, 'productId', e.target.value);
                        if(prod && prod.weight) updateAllocation(i, 'weight', prod.weight);
                      }}>
                        <option value="">Selecione um cookie...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      
                      <div className="flex items-center justify-between w-full md:w-auto gap-3">
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-gray-500 font-bold uppercase">Peso (g)</span>
                          <input type="number" min="1" className="w-16 p-2 border rounded-lg bg-white dark:bg-gray-900 text-sm text-center font-bold text-gray-800 dark:text-white" value={alloc.weight} onChange={e => updateAllocation(i, 'weight', Number(e.target.value))} />
                        </div>
                        <span className="font-black text-gray-400">X</span>
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-gray-500 font-bold uppercase">Unidades</span>
                          <input type="number" min="1" className="w-16 p-2 border rounded-lg bg-white dark:bg-gray-900 text-sm text-center font-black text-brand-dark" value={alloc.qty} onChange={e => updateAllocation(i, 'qty', Number(e.target.value))} />
                        </div>
                        <button onClick={() => removeAllocation(i)} className="text-red-500 hover:text-red-700 p-2 mt-4"><Trash2 size={18}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 border-2 border-dashed rounded-xl dark:border-gray-700 text-gray-400 font-bold">Selecione uma massa para iniciar a contabilidade.</div>
              )}
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-900 md:rounded-b-2xl shrink-0">
              <div className="flex justify-between items-center text-gray-300 text-sm mb-1">
                <span>Massa Total Disponível:</span><span className="font-bold">{totalDoughAvailable.toFixed(0)}g</span>
              </div>
              <div className={`flex justify-between items-center p-3 rounded-lg mb-4 border mt-2 ${leftoverDough < 0 ? 'bg-red-500/20 text-red-400 border-red-500' : 'bg-green-500/20 text-green-400 border-green-500'}`}>
                <span className="text-sm font-bold uppercase">Restolho (Massa Solta):</span><span className="font-black text-xl">{leftoverDough.toFixed(0)}g</span>
              </div>
              <div className="border-t border-gray-700 pt-4 mb-4">
                <label className="text-sm font-bold mb-1 flex items-center gap-1 text-white"><CalendarClock size={16}/> Data dessa Fornada:</label>
                <input type="date" className="w-full p-3 rounded-lg bg-gray-800 text-white outline-none border border-gray-700 focus:border-brand transition-colors" value={calcDate} onChange={e => setCalcDate(e.target.value)} />
                <p className="text-[10px] text-gray-400 mt-2 italic">A data em que os cookies estarão fisicamente na prateleira.</p>
              </div>
              
              <Button 
                onClick={handleLaunchBatch} 
                className={`w-full h-14 text-lg font-black shadow-lg ${leftoverDough < 0 || allocations.length === 0 ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-brand text-yellow-950 hover:bg-brand-dark hover:text-white border-none'}`} 
                disabled={!selectedRecipe || leftoverDough < 0 || allocations.length === 0}
              >
                🚀 ASSAR E INJETAR NA VITRINE
              </Button>
            </div>
            
          </div>
        </div>
      )}

      {/* MODAL DE CRIAÇÃO (INSUMO E RECEITAS) */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={activeTab === 'ingredients' ? 'Ficha de Insumo' : 'Ficha da Receita'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {activeTab === 'ingredients' ? (
            <>
              <Input required label="Nome" placeholder="Ex: Farinha de Trigo" value={ingForm.name} onChange={e => setIngForm({...ingForm, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <Input required label="Preço do Pacote (R$)" placeholder="Ex: 5,50" value={ingForm.packagePrice} onChange={e => setIngForm({...ingForm, packagePrice: e.target.value})} />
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
                  <option value="" disabled>Selecione...</option>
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
            </>
          )}
          <Button type="submit" className="mt-2 h-12 text-base shadow-md">Salvar Ficha</Button>
        </form>
      </Modal>
    </div>
  );
};
