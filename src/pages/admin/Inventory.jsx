import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Beaker, Apple, Calculator, CalendarClock, ShoppingCart, Check, X, AlertTriangle } from 'lucide-react';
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

  const [isCalcOpen, setIsCalcOpen] = useState(false);
  const [calcRecipeId, setCalcRecipeId] = useState('');
  const [calcMultiplier, setCalcMultiplier] = useState(1);
  const [calcDate, setCalcDate] = useState(new Date().toISOString().split('T')[0]);
  const [allocations, setAllocations] = useState([]); 

  useEffect(() => { fetchInventory(); fetchProducts(); fetchPendingOrders(); }, [fetchInventory, fetchProducts, fetchPendingOrders]);

  const openModal = (item = null) => {
    if (activeTab === 'ingredients') setIngForm(item ? { ...item } : { name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
    else setRecipeForm(item ? { ...item } : { name: '', yieldAmount: '', ingredients: [] });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeTab === 'ingredients') await saveIngredient(editingItem?.id, { ...ingForm, packagePrice: Number(String(ingForm.packagePrice).replace(',', '.')), packageSize: Number(ingForm.packageSize), currentStock: Number(ingForm.currentStock) });
    else await saveBaseRecipe(editingItem?.id, { ...recipeForm, yieldAmount: Number(recipeForm.yieldAmount) });
    setIsModalOpen(false);
  };

  const addIngredientToRecipe = (ingredientId) => {
    if (!ingredientId || recipeForm.ingredients.find(i => i.ingredientId === ingredientId)) return;
    setRecipeForm({ ...recipeForm, ingredients: [...recipeForm.ingredients, { ingredientId, amount: 0 }] });
  };
  const updateRecipeIngredientAmount = (id, amount) => setRecipeForm({ ...recipeForm, ingredients: recipeForm.ingredients.map(i => i.ingredientId === id ? { ...i, amount: Number(amount) } : i) });

  // AUTOPREENCHER ALLOCATIONS BASEADO NA MASSA ESCOLHIDA
  const handleRecipeChange = (e) => {
    const selectedId = e.target.value;
    setCalcRecipeId(selectedId);
    
    // Procura no catálogo todos os cookies que têm ESSA MASSA na ficha técnica!
    const suggestedCookies = products.filter(p => p.recipeItems?.find(ri => ri.id === selectedId));
    
    // Adiciona eles automaticamente na balança com o peso padrão
    const newAllocations = suggestedCookies.map(cookie => ({
      productId: cookie.id,
      weight: cookie.weight || 80, // O Peso que a gente acabou de criar no Catálogo
      qty: 0
    }));
    
    setAllocations(newAllocations);
  };

  const selectedRecipe = baseRecipes.find(r => r.id === calcRecipeId);
  const totalDoughAvailable = selectedRecipe ? selectedRecipe.yieldAmount * calcMultiplier : 0;
  const totalDoughUsed = allocations.reduce((acc, alloc) => acc + (alloc.weight * alloc.qty), 0);
  const leftoverDough = totalDoughAvailable - totalDoughUsed;

  let canProduce = true;
  const shoppingList = [];
  let marketCost = 0;

  if (selectedRecipe) {
    selectedRecipe.ingredients.forEach(req => {
      const dbIng = ingredients.find(i => i.id === req.ingredientId);
      if (dbIng) {
        const requiredAmount = req.amount * calcMultiplier;
        const currentStock = dbIng.currentStock || 0;
        if (currentStock < requiredAmount) {
          canProduce = false;
          const deficit = requiredAmount - currentStock;
          const packagesNeeded = Math.ceil(deficit / dbIng.packageSize);
          const cost = packagesNeeded * dbIng.packagePrice;
          marketCost += cost;
          shoppingList.push({ name: dbIng.name, qty: packagesNeeded, cost });
        }
      }
    });
  }

  const addAllocation = () => setAllocations([...allocations, { productId: '', weight: 80, qty: 0 }]);
  const updateAllocation = (index, field, value) => { const newAlloc = [...allocations]; newAlloc[index][field] = value; setAllocations(newAlloc); };
  const removeAllocation = (index) => setAllocations(allocations.filter((_, i) => i !== index));

  const handleLaunchBatch = async () => {
    if (!canProduce) return alert("Falta ingredientes! Verifique a lista de compras.");
    if (leftoverDough < 0) return alert("Você está usando mais massa do que a receita produz!");
    if(!window.confirm(`Você vai assar e enviar os cookies para a vitrine no dia ${calcDate.split('-').reverse().join('/')}. Os ingredientes serão descontados do seu estoque físico. Confirmar?`)) return;

    const deductSuccess = await deductIngredientsForBatch(calcRecipeId, calcMultiplier);
    if(!deductSuccess) return alert("Erro ao baixar insumos.");

    const validAllocations = allocations.filter(a => a.productId && a.qty > 0);
    const updates = validAllocations.map(alloc => {
      const prod = products.find(p => p.id === alloc.productId);
      return { productId: alloc.productId, newStock: (prod.stock || 0) + Number(alloc.qty), date: calcDate };
    });

    const success = await batchUpdateStock(updates);
    if (success) { alert("Fornada Injetada! Estoque Atualizado!"); setAllocations([]); setCalcRecipeId(''); setIsCalcOpen(false); }
  };

  const getIngredientDemand = () => {
    const demandMap = {}; 
    pendingOrders.forEach(order => {
      if (order.items) {
        order.items.forEach(item => {
          const product = products.find(p => p.name === item.name);
          if (product && product.recipeItems) {
            product.recipeItems.forEach(ri => {
              if (ri.type === 'ingredient') {
                if(!demandMap[ri.id]) demandMap[ri.id] = 0;
                demandMap[ri.id] += ri.amount * item.quantity;
              } else if (ri.type === 'baseRecipe') {
                const baseRec = baseRecipes.find(b => b.id === ri.id);
                if (baseRec && baseRec.ingredients) {
                  const massMultiplier = ri.amount / baseRec.yieldAmount; 
                  baseRec.ingredients.forEach(bi => {
                    if(!demandMap[bi.ingredientId]) demandMap[bi.ingredientId] = 0;
                    demandMap[bi.ingredientId] += (bi.amount * massMultiplier) * item.quantity;
                  });
                }
              }
            });
          }
        });
      }
    });
    return demandMap;
  };

  const currentDemand = getIngredientDemand();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div><h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><PackageSearch /> Estoque & PCP</h1></div>
        <Button onClick={() => setIsCalcOpen(true)} className="bg-orange-500 hover:bg-orange-600 text-white"><Calculator size={20} className="mr-2 hidden sm:block"/> Lançar Produção</Button>
      </div>

      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setActiveTab('ingredients')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'ingredients' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Apple size={18} /> Insumos & Compras</button>
          <button onClick={() => setActiveTab('recipes')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'recipes' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Beaker size={18} /> Massas (Base)</button>
        </div>
        <Button onClick={() => openModal()} className="h-9 text-sm shrink-0 mb-1"><Plus size={16} className="mr-1"/> {activeTab === 'ingredients' ? 'Novo Insumo' : 'Nova Receita'}</Button>
      </div>

      <div className="mt-2">
        {loading ? <p className="text-gray-500 animate-pulse">Carregando...</p> : (
          <div className="flex flex-col gap-4">
            
            {activeTab === 'ingredients' && (
              <Card className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                        <th className="p-4 font-bold">Insumo</th>
                        <th className="p-4 font-bold">Pacote (R$)</th>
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
                              {ing.name} {ing.hasWaste && <span className="bg-red-100 text-red-600 text-[9px] px-1.5 py-0.5 rounded" title="2% Quebra">2%</span>}
                            </td>
                            <td className="p-4 text-sm text-gray-600 dark:text-gray-400">R$ {ing.packagePrice.toFixed(2)} <span className="text-xs">/{ing.packageSize}g</span></td>
                            <td className="p-4 font-black text-brand-dark">{ing.currentStock}g</td>
                            <td className="p-4 text-sm text-gray-500">{requiredGrams}g</td>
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
                      <p className="text-sm text-gray-500">Rendimento: {rec.yieldAmount}g</p>
                      <p className="text-sm font-bold text-brand-dark mt-2">Custo: R$ {cost.toFixed(2)}</p>
                      <div className="flex gap-2 mt-4 border-t border-gray-100 dark:border-gray-700 pt-2"><button onClick={() => openModal(rec)} className="text-blue-500"><Edit size={18}/></button></div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {isCalcOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4 transition-all">
          <div className="bg-white dark:bg-gray-900 w-full max-w-2xl h-full md:rounded-2xl shadow-2xl flex flex-col animate-in slide-in-from-right">
            <div className="p-4 flex justify-between items-center border-b dark:border-gray-800 bg-orange-50 dark:bg-orange-900/10 md:rounded-t-2xl shrink-0">
              <h2 className="text-lg font-black text-orange-600 flex items-center gap-2"><Calculator /> Lançar Produção</h2>
              <button onClick={() => setIsCalcOpen(false)} className="p-2 bg-white dark:bg-gray-800 rounded-full hover:bg-gray-100"><X size={20}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <div className="flex flex-col gap-1 md:col-span-2">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Qual Massa Base vai bater?</label>
                  <select className="p-3 border rounded-lg bg-white dark:bg-gray-900 text-gray-800 dark:text-white outline-none" value={calcRecipeId} onChange={handleRecipeChange}>
                    <option value="">Selecione uma receita...</option>
                    {baseRecipes.map(r => <option key={r.id} value={r.id}>{r.name} (Rende {r.yieldAmount}g)</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Qtd Receitas</label>
                  <input type="number" min="0.5" step="0.5" className="p-3 border rounded-lg bg-white dark:bg-gray-900 text-gray-800 dark:text-white outline-none font-black text-center" value={calcMultiplier} onChange={e => setCalcMultiplier(Number(e.target.value))} />
                </div>
              </div>

              {selectedRecipe && !canProduce && (
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-200 dark:border-red-800">
                  <h3 className="font-bold text-red-600 dark:text-red-400 flex items-center gap-2 mb-2"><ShoppingCart size={18}/> Faltam Insumos! Vá ao Mercado.</h3>
                  <ul className="text-sm text-red-800 dark:text-red-300 space-y-1 mb-3">
                    {shoppingList.map((item, idx) => <li key={idx}>• Comprar <strong>{item.qty}x {item.name}</strong> (R$ {item.cost.toFixed(2)})</li>)}
                  </ul>
                  <p className="text-xs font-black text-red-500 border-t border-red-200 dark:border-red-800/50 pt-2">Custo Estimado da Compra: R$ {marketCost.toFixed(2)}</p>
                </div>
              )}

              {selectedRecipe ? (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-800 dark:text-white">Para quais produtos a massa vai?</h3>
                    <Button onClick={addAllocation} className="bg-blue-600 hover:bg-blue-700 py-1 text-sm"><Plus size={16}/> Add Cookie</Button>
                  </div>
                  <p className="text-xs text-gray-500 italic mb-4">Os cookies da lista abaixo são os que usam esta massa em suas receitas.</p>
                  
                  {allocations.map((alloc, i) => (
                    <div key={i} className="flex flex-col md:flex-row gap-2 mb-3 bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg items-center border dark:border-gray-700">
                      <select className="flex-1 w-full p-2 border rounded bg-white dark:bg-gray-900 text-sm text-gray-800 dark:text-white" value={alloc.productId} onChange={e => updateAllocation(i, 'productId', e.target.value)}>
                        <option value="">Qual Cookie?</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      <div className="flex items-center justify-between w-full md:w-auto gap-2">
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-gray-500 font-bold uppercase">Peso (g)</span>
                          <input type="number" className="w-16 p-2 border rounded bg-white dark:bg-gray-900 text-sm text-center font-bold text-gray-800 dark:text-white" value={alloc.weight} onChange={e => updateAllocation(i, 'weight', Number(e.target.value))} />
                        </div>
                        <span className="font-black text-gray-400">X</span>
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-gray-500 font-bold uppercase">Unidades</span>
                          <input type="number" className="w-16 p-2 border rounded bg-white dark:bg-gray-900 text-sm text-center font-black text-brand-dark" value={alloc.qty} onChange={e => updateAllocation(i, 'qty', Number(e.target.value))} />
                        </div>
                        <button onClick={() => removeAllocation(i)} className="text-red-500 hover:text-red-700 p-2 mt-4"><Trash2 size={18}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 border-2 border-dashed rounded-xl dark:border-gray-700 text-gray-400 font-bold">Selecione uma massa para começar.</div>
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
                <label className="text-sm font-bold mb-1 flex items-center gap-1 text-white"><CalendarClock size={16}/> Data de Produção:</label>
                <input type="date" className="w-full p-2 rounded bg-gray-800 text-white outline-none border border-gray-700" value={calcDate} onChange={e => setCalcDate(e.target.value)} />
                <p className="text-[10px] text-gray-400 mt-1 italic">Essa data vai travar o calendário do cliente na loja online caso zere a Pronta Entrega!</p>
              </div>
              <Button onClick={handleLaunchBatch} className={`w-full h-14 text-lg font-black shadow-lg ${!canProduce ? 'bg-gray-500 text-gray-300' : 'bg-brand text-yellow-950 hover:bg-brand-dark hover:text-white border-none'}`} disabled={!selectedRecipe || leftoverDough < 0 || allocations.length === 0 || !canProduce}>
                {canProduce ? '🚀 LANÇAR NA VITRINE' : '⚠️ ESTOQUE INSUFICIENTE'}
              </Button>
            </div>
            
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={activeTab === 'ingredients' ? 'Ingrediente' : 'Receita Base'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {activeTab === 'ingredients' ? (
            <>
              <Input required label="Nome" value={ingForm.name} onChange={e => setIngForm({...ingForm, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <Input required label="Preço Pacote (R$)" value={ingForm.packagePrice} onChange={e => setIngForm({...ingForm, packagePrice: e.target.value})} />
                <Input required label="Tamanho (g/ml)" type="number" value={ingForm.packageSize} onChange={e => setIngForm({...ingForm, packageSize: e.target.value})} />
              </div>
              <Input required label="Estoque Atual" type="number" value={ingForm.currentStock} onChange={e => setIngForm({...ingForm, currentStock: e.target.value})} />
              <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={ingForm.hasWaste} onChange={e => setIngForm({...ingForm, hasWaste: e.target.checked})} className="w-5 h-5 text-brand rounded" />Aplicar 2% de desperdício</label>
            </>
          ) : (
            <>
              <Input required label="Nome da Massa" value={recipeForm.name} onChange={e => setRecipeForm({...recipeForm, name: e.target.value})} />
              <Input required label="Rendimento (g)" type="number" value={recipeForm.yieldAmount} onChange={e => setRecipeForm({...recipeForm, yieldAmount: e.target.value})} />
              <div className="border p-3 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-600">
                <label className="text-sm font-bold mb-2 block dark:text-gray-300">Adicionar Ingrediente</label>
                <select className="w-full p-3 border rounded-lg mb-3 bg-white dark:bg-gray-900 text-gray-900 dark:text-white" onChange={(e) => addIngredientToRecipe(e.target.value)} defaultValue=""><option value="" disabled>Selecione...</option>{ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
                {recipeForm.ingredients.map(req => (
                  <div key={req.ingredientId} className="flex justify-between items-center gap-2 mb-2 bg-white dark:bg-gray-900 p-2 rounded border dark:border-gray-700">
                    <span className="text-sm font-bold w-1/2 truncate dark:text-gray-200">{ingredients.find(i => i.id === req.ingredientId)?.name}</span>
                    <Input type="number" placeholder="Gramas" value={req.amount} onChange={e => updateRecipeIngredientAmount(req.ingredientId, e.target.value)} />
                    <button type="button" onClick={() => setRecipeForm({...recipeForm, ingredients: recipeForm.ingredients.filter(i => i.ingredientId !== req.ingredientId)})} className="text-red-500"><Trash2 size={18}/></button>
                  </div>
                ))}
              </div>
              <div className="text-right font-black text-brand-dark text-lg">Custo: R$ {calculateRecipeCost(recipeForm.ingredients).toFixed(2)}</div>
            </>
          )}
          <Button type="submit" className="mt-4">Salvar</Button>
        </form>
      </Modal>
    </div>
  );
};
