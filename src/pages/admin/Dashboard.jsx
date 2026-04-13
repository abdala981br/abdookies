import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, Check, Zap, Edit2 } from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog'; // Puxa os produtos!
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const Dashboard = () => {
  const { metrics, fetchMetrics } = useDashboard();
  const { registerSale } = useOperations();
  const { products, fetchProducts } = useCatalog(); // Traz os cookies
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });

  // Venda Rápida Super Completa
  const today = new Date().toISOString().split('T')[0];
  const [quickSale, setQuickSale] = useState({ 
    date: today, productId: '', quantity: 1, customerName: '', referredBy: '' 
  });
  const [isSelling, setIsSelling] = useState(false);
  
  useEffect(() => { 
    fetchMetrics(); 
    fetchProducts(); 
  }, [fetchMetrics, fetchProducts]);

  const handleSaveGoals = () => {
    localStorage.setItem('abdookies_goals', JSON.stringify(goals));
    setIsEditingGoals(false);
  };

  const handleQuickSale = async (e) => {
    e.preventDefault();
    if(!quickSale.productId) return alert("Selecione um produto!");
    
    setIsSelling(true);
    const selectedProduct = products.find(p => p.id === quickSale.productId);
    const totalPrice = selectedProduct.price * quickSale.quantity;

    await registerSale({
      customerName: quickSale.customerName || "Venda Balcão",
      referredBy: quickSale.referredBy || "",
      items: [{ ...selectedProduct, quantity: Number(quickSale.quantity) }],
      total: totalPrice,
      type: 'quick_sale',
      date: quickSale.date
    });

    setQuickSale({ date: today, productId: '', quantity: 1, customerName: '', referredBy: '' });
    await fetchMetrics();
    setIsSelling(false);
    alert("🔥 Venda rápida lançada com sucesso!");
  };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Visão Geral
        </h1>
      </div>

      {/* MÉTRICAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex items-center gap-4"><div className="p-4 bg-green-100 text-green-600 rounded-xl"><DollarSign size={24} /></div><div><p className="text-sm text-gray-500">Faturamento</p><p className="text-2xl font-black">R$ {metrics.revenue.toFixed(2)}</p></div></Card>
        <Card className="flex items-center gap-4"><div className="p-4 bg-brand/20 text-brand-dark rounded-xl"><Cookie size={24} /></div><div><p className="text-sm text-gray-500">Vendas</p><p className="text-2xl font-black">{metrics.salesCount} Pedidos</p></div></Card>
        <Card className="flex items-center gap-4"><div className="p-4 bg-blue-100 text-blue-600 rounded-xl"><Users size={24} /></div><div><p className="text-sm text-gray-500">Clientes</p><p className="text-2xl font-black">{metrics.customersCount} Clientes</p></div></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* METAS */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card>
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Acompanhamento de Metas</h3>
              {isEditingGoals ? (
                <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1 rounded"><Check size={16} /> Salvar</button>
              ) : (
                <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand"><Edit2 size={16} /> Editar</button>
              )}
            </div>
            {/* Barras de progresso (código simplificado para caber) */}
            <div className="mb-4">
               <div className="flex justify-between text-sm font-bold mb-1">
                 <span>Meta Diária {isEditingGoals ? <input type="number" className="border ml-2 w-20 px-1 font-normal text-black" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/> : `(R$ ${goals.daily})`}</span>
                 <span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 rounded-full"><div className="h-full bg-brand" style={{width:`${salesPercentDaily}%`}}></div></div>
            </div>
            <div>
               <div className="flex justify-between text-sm font-bold mb-1">
                 <span>Meta Semanal {isEditingGoals ? <input type="number" className="border ml-2 w-20 px-1 font-normal text-black" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/> : `(R$ ${goals.weekly})`}</span>
                 <span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 rounded-full"><div className="h-full bg-blue-500" style={{width:`${salesPercentWeekly}%`}}></div></div>
            </div>
          </Card>
        </div>

        {/* VENDA RÁPIDA SUPER DESTACADA */}
        <Card className="bg-gradient-to-br from-brand to-brand-dark border-none shadow-lg text-yellow-900">
          <h3 className="text-xl font-black flex items-center gap-2 mb-4">
            <Zap size={24} /> VENDA RÁPIDA
          </h3>
          <form onSubmit={handleQuickSale} className="flex flex-col gap-3 bg-white/20 p-4 rounded-xl backdrop-blur-sm">
            <Input required type="date" label="Data" value={quickSale.date} onChange={e => setQuickSale({...quickSale, date: e.target.value})} className="border-none bg-white/50" />
            
            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold">Produto</label>
              <select required className="p-2 rounded-lg bg-white/80 outline-none" value={quickSale.productId} onChange={e => setQuickSale({...quickSale, productId: e.target.value})}>
                <option value="">Selecione um cookie...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
              </select>
            </div>

            <Input required type="number" label="Quantidade" min="1" value={quickSale.quantity} onChange={e => setQuickSale({...quickSale, quantity: e.target.value})} className="border-none bg-white/50" />
            <Input label="Nome do Cliente" value={quickSale.customerName} onChange={e => setQuickSale({...quickSale, customerName: e.target.value})} className="border-none bg-white/50" />
            <Input label="Quem Indicou?" value={quickSale.referredBy} onChange={e => setQuickSale({...quickSale, referredBy: e.target.value})} className="border-none bg-white/50" />
            
            <Button type="submit" disabled={isSelling} className="mt-2 bg-yellow-900 text-brand hover:bg-yellow-950 font-black text-lg h-12 shadow-xl">
              {isSelling ? 'Lançando...' : '💰 REGISTRAR VENDA'}
            </Button>
          </form>
        </Card>

      </div>
    </div>
  );
};
