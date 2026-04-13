import React, { useEffect, useState } from 'react';
import { PackageSearch, Plus, Edit, Trash2, Beaker, Apple, Calculator, CalendarClock } from 'lucide-react';
import { useInventory } from '../../hooks/useInventory';
import { useCatalog } from '../../hooks/useCatalog'; // IMPORT NOVO
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Inventory = () => {
  const { ingredients, baseRecipes, loading, fetchInventory, saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost } = useInventory();
  const { products, fetchProducts, batchUpdateStock } = useCatalog(); // IMPORT NOVO
  
  const [activeTab, setActiveTab] = useState('ingredients');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [ingForm, setIngForm] = useState({ name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
  const [recipeForm, setRecipeForm] = useState({ name: '', yieldAmount: '', ingredients: [] });

  // ESTADOS DA CALCULADORA DE FORNADAS
  const [calcRecipeId, setCalcRecipeId] = useState('');
  const [calcMultiplier, setCalcMultiplier] = useState(1);
  const [calcDate, setCalcDate] = useState(new Date().toISOString().split('T')[0]);
  const [allocations, setAllocations] = useState([]); 

  useEffect(() => { fetchInventory(); fetchProducts(); }, [fetchInventory, fetchProducts]);

  const openModal = (item = null) => {
    if (activeTab === 'ingredients') setIngForm(item ? { ...item } : { name: '', packagePrice: '', packageSize: '', currentStock: '', hasWaste: false });
    else setRecipeForm(item ? { ...item } : { name: '', yieldAmount: '', ingredients: [] });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (activeTab === 'ingredients') {
      await saveIngredient(editingItem?.id, { ...ingForm, packagePrice: Number(String(ingForm.packagePrice).replace(',', '.')), packageSize: Number(ingForm.packageSize), currentStock: Number(ingForm.currentStock) });
    } else {
      await saveBaseRecipe(editingItem?.id, { ...recipeForm, yieldAmount: Number(recipeForm.yieldAmount) });
    }
    setIsModalOpen(false);
  };

  const addIngredientToRecipe = (ingredientId) => {
    if (!ingredientId || recipeForm.ingredients.find(i => i.ingredientId === ingredientId)) return;
    setRecipeForm({ ...recipeForm, ingredients: [...recipeForm.ingredients, { ingredientId, amount: 0 }] });
  };
  const updateRecipeIngredientAmount = (id, amount) => {
    setRecipeForm({ ...recipeForm, ingredients: recipeForm.ingredients.map(i => i.ingredientId === id ? { ...i, amount: Number(amount) } : i) });
  };

  // MATEMÁTICA DA CALCULADORA DE FORNADAS
  const selectedRecipe = baseRecipes.find(r => r.id === calcRecipeId);
  const totalDoughAvailable = selectedRecipe ? selectedRecipe.yieldAmount * calcMultiplier : 0;
  
  const totalDoughUsed = allocations.reduce((acc, alloc) => acc + (alloc.weight * alloc.qty), 0);
  const leftoverDough = totalDoughAvailable - totalDoughUsed;

  const addAllocation = () => setAllocations([...allocations, { productId: '', weight: 80, qty: 0 }]);
  const updateAllocation = (index, field, value) => {
    const newAlloc = [...allocations];
    newAlloc[index][field] = value;
    setAllocations(newAlloc);
  };
  const removeAllocation = (index) => setAllocations(allocations.filter((_, i) => i !== index));

  const handleLaunchBatch = async () => {
    if (leftoverDough < 0) return alert("Falta massa! Você está usando mais do que produz.");
    if (allocations.length === 0) return alert("Adicione cookies para produzir.");
    
    // Filtra só os que tem produto e quantidade > 0
    const validAllocations = allocations.filter(a => a.productId && a.qty > 0);
    
    // Puxa o estoque atual de cada um e soma a nova fornada
    const updates = validAllocations.map(alloc => {
      const prod = products.find(p => p.id === alloc.productId);
      const currentStock = prod.stock || 0;
      return {
        productId: alloc.productId,
        newStock: currentStock + Number(alloc.qty),
        date: calcDate // A data que o admin preencheu
      };
    });

    const success = await batchUpdateStock(updates);
    if (success) {
      alert("✅ Fornada lançada na Loja Pública com sucesso!");
      setAllocations([]);
      setCalcRecipeId('');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <PackageSearch /> Estoque & PCP
        </h1>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <button onClick={() => setActiveTab('ingredients')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'ingredients' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Apple size={18} /> Insumos</button>
        <button onClick={() => setActiveTab('recipes')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'recipes' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Beaker size={18} /> Massas (Receitas)</button>
        <button onClick={() => setActiveTab('calculator')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'calculator' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-500'}`}><Calculator size={18} /> Calculadora de Fornadas</button>
      </div>

      {/* ABA 3: A NOVA CALCULADORA DE FORNADAS (PCP) */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Card className="xl:col-span-2">
            <h2 className="text-xl font-black mb-4 text-orange-600 flex items-center gap-2"><Calculator /> Divisão de Massas</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-100 dark:border-orange-800">
              <div className="flex flex-col gap-1 md:col-span-2">
                <label className="text-sm font-bold">Qual Massa Base vai bater?</label>
                <select className="p-2 border rounded-lg dark:bg-gray-800 outline-none" value={calcRecipeId} onChange={e => setCalcRecipeId(e.target.value)}>
                  <option value="">Selecione uma receita...</option>
                  {baseRecipes.map(r => <option key={r.id} value={r.id}>{r.name} (Rende {r.yieldAmount}g)</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold">Quantas receitas?</label>
                <input type="number" min="1" step="0.5" className="p-2 border rounded-lg dark:bg-gray-800 outline-none" value={calcMultiplier} onChange={e => setCalcMultiplier(Number(e.target.value))} />
              </div>
            </div>

            {selectedRecipe ? (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-800 dark:text-white">O que você vai produzir com essa massa?</h3>
                  <Button onClick={addAllocation} className="bg-blue-600 hover:bg-blue-700 py-1 text-sm"><Plus size={16}/> Adicionar Cookie</Button>
                </div>
                
                {allocations.map((alloc, i) => (
                  <div key={i} className="flex flex-col md:flex-row gap-2 mb-3 bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg items-center border dark:border-gray-700">
                    <select className="flex-1 p-2 border rounded dark:bg-gray-900 text-sm" value={alloc.productId} onChange={e => updateAllocation(i, 'productId', e.target.value)}>
                      <option value="">Qual Cookie?</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Peso (g)</span>
                        <input type="number" className="w-20 p-2 border rounded dark:bg-gray-900 text-sm text-center" value={alloc.weight} onChange={e => updateAllocation(i, 'weight', Number(e.target.value))} />
                      </div>
                      <span className="font-black text-gray-400">X</span>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-bold uppercase">Unidades</span>
                        <input type="number" className="w-20 p-2 border rounded dark:bg-gray-900 text-sm text-center font-bold text-brand-dark" value={alloc.qty} onChange={e => updateAllocation(i, 'qty', Number(e.target.value))} />
                      </div>
                      <button onClick={() => removeAllocation(i)} className="text-red-500 hover:text-red-700 p-2 mt-4"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-6">Selecione uma massa acima para começar a dividir.</p>
            )}
          </Card>

          {/* PAINEL LATERAL: MATEMÁTICA E LANÇAMENTO */}
          <div>
            <Card className="sticky top-4 bg-gray-900 text-white border-none shadow-2xl">
              <h2 className="text-lg font-black mb-4 text-brand flex items-center gap-2"><Beaker /> Balança Digital</h2>
              
              <div className="flex justify-between items-center bg-white/10 p-3 rounded-lg mb-2">
                <span className="text-sm">Massa Total Disponível:</span>
                <span className="font-black text-xl">{totalDoughAvailable.toFixed(0)}g</span>
              </div>
              
              <div className="flex justify-between items-center bg-white/10 p-3 rounded-lg mb-2">
                <span className="text-sm">Massa Utilizada:</span>
                <span className="font-black text-xl text-orange-400">{totalDoughUsed.toFixed(0)}g</span>
              </div>

              <div className={`flex justify-between items-center p-3 rounded-lg mb-6 ${leftoverDough < 0 ? 'bg-red-500/20 text-red-400 border border-red-500' : 'bg-green-500/20 text-green-400 border border-green-500'}`}>
                <span className="text-sm font-bold">Restolho (Sobra):</span>
                <span className="font-black text-2xl">{leftoverDough.toFixed(0)}g</span>
              </div>

              <div className="border-t border-gray-700 pt-4 mb-4">
                <label className="text-sm font-bold mb-1 flex items-center gap-1"><CalendarClock size={16}/> Data dessa Fornada:</label>
                <input type="date" className="w-full p-2 rounded bg-gray-800 text-white outline-none border border-gray-700" value={calcDate} onChange={e => setCalcDate(e.target.value)} />
                <p className="text-[10px] text-gray-400 mt-1 italic">Essa data vai travar o calendário do cliente na loja online!</p>
              </div>

              <Button onClick={handleLaunchBatch} className="w-full h-14 text-lg font-black bg-brand text-yellow-900 hover:bg-brand-dark hover:text-white border-none" disabled={!selectedRecipe || leftoverDough < 0 || allocations.length === 0}>
                🚀 LANÇAR NA VITRINE
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* ABAS INGREDIENTES E RECEITAS CONTINUAM IGUAIS... */}
      <div className="mt-4">
        {loading ? <p className="text-gray-500">Carregando...</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {activeTab === 'ingredients' && ingredients.map(ing => (
              <Card key={ing.id} className="relative">
                {ing.hasWaste && <span className="absolute top-2 right-2 bg-red-100 text-red-600 text-[10px] px-2 py-1 rounded font-bold">2% Desperdício</span>}
                <div className="flex justify-between items-start mb-2"><h3 className="font-bold text-lg">{ing.name}</h3></div>
                <p className="text-sm text-gray-500">Pacote: {ing.packageSize}g (R$ {Number(ing.packagePrice).toFixed(2)})</p>
                <p className="text-sm font-bold mt-2">Estoque: {ing.currentStock}g</p>
                <div className="flex gap-2 mt-4"><button onClick={() => openModal(ing)} className="text-blue-500"><Edit size={18}/></button><button onClick={() => deleteIngredient(ing.id)} className="text-red-500"><Trash2 size={18}/></button></div>
              </Card>
            ))}

            {activeTab === 'recipes' && baseRecipes.map(rec => {
              const cost = calculateRecipeCost(rec.ingredients);
              const costPerGram = cost / rec.yieldAmount;
              return (
                <Card key={rec.id} className="border-l-4 border-blue-500">
                  <h3 className="font-bold text-lg mb-2">{rec.name}</h3>
                  <p className="text-sm text-gray-500">Rendimento Total: {rec.yieldAmount}g</p>
                  <p className="text-sm font-bold text-brand-dark mt-2">Custo Total: R$ {cost.toFixed(2)}</p>
                  <p className="text-xs text-gray-400">R$ {costPerGram.toFixed(3)} por grama</p>
                  <div className="flex gap-2 mt-4 border-t pt-2"><button onClick={() => openModal(rec)} className="text-blue-500"><Edit size={18}/></button></div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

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
              <label className="flex items-center gap-2 cursor-pointer mt-2">
                <input type="checkbox" checked={ingForm.hasWaste} onChange={e => setIngForm({...ingForm, hasWaste: e.target.checked})} className="text-brand focus:ring-brand w-5 h-5 rounded" />
                Aplicar taxa de desperdício (2%)
              </label>
            </>
          ) : (
            <>
              <Input required label="Nome da Massa/Receita" value={recipeForm.name} onChange={e => setRecipeForm({...recipeForm, name: e.target.value})} />
              <Input required label="Rendimento Total (Quantas gramas gera?)" type="number" value={recipeForm.yieldAmount} onChange={e => setRecipeForm({...recipeForm, yieldAmount: e.target.value})} />
              
              <div className="border p-3 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-600">
                <label className="text-sm font-bold mb-2 block dark:text-gray-300">Adicionar Ingrediente à Receita</label>
                <select className="w-full p-3 border rounded-lg mb-3 dark:bg-gray-900 dark:border-gray-700" onChange={(e) => addIngredientToRecipe(e.target.value)} defaultValue="">
                  <option value="" disabled>Selecione um ingrediente...</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>

                {recipeForm.ingredients.map(req => {
                  const ingName = ingredients.find(i => i.id === req.ingredientId)?.name;
                  return (
                    <div key={req.ingredientId} className="flex justify-between items-center gap-2 mb-2 bg-white dark:bg-gray-900 p-2 rounded border dark:border-gray-700">
                      <span className="text-sm font-bold w-1/2 truncate dark:text-gray-200">{ingName}</span>
                      <Input type="number" placeholder="Gramas" value={req.amount} onChange={e => updateRecipeIngredientAmount(req.ingredientId, e.target.value)} />
                      <button type="button" onClick={() => setRecipeForm({...recipeForm, ingredients: recipeForm.ingredients.filter(i => i.ingredientId !== req.ingredientId)})} className="text-red-500"><Trash2 size={18}/></button>
                    </div>
                  )
                })}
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
