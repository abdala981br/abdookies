import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, Check, Zap, Edit2, AlertOctagon } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog'; 
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export const Dashboard = () => {
  const { metrics, fetchMetrics } = useDashboard();
  const { registerSale } = useOperations();
  const { products, fetchProducts } = useCatalog();
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });

  const today = new Date().toISOString().split('T')[0];
  const [quickSale, setQuickSale] = useState({ 
    date: today, productId: '', quantity: 1, customerName: '', referredBy: '' 
  });
  const [isSelling, setIsSelling] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  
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

  // BOTÃO VERMELHO: LIMPEZA DE DADOS DE TESTE
  const handleFactoryReset = async () => {
    const confirm1 = window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, faturamento, clientes e pedidos pendentes. O seu catálogo e receitas continuarão intactos. Deseja continuar?");
    if (!confirm1) return;
    
    const confirm2 = window.prompt("Digite 'ZERAR' em maiúsculo para confirmar a exclusão de todo o histórico:");
    if (confirm2 !== 'ZERAR') return alert("Operação cancelada.");

    setIsResetting(true);
    const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

    try {
      // 1. Deleta todo o histórico de Vendas
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      for (const d of salesSnap.docs) await deleteDoc(d.ref);

      // 2. Deleta todos os Clientes
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      for (const d of customersSnap.docs) await deleteDoc(d.ref);

      // 3. Deleta Encomendas Manuais
      const resSnap = await getDocs(collection(db, `admins/${adminUid}/reservations`));
      for (const d of resSnap.docs) await deleteDoc(d.ref);

      // 4. Deleta Pedidos do Site (Online Orders)
      const onlineSnap = await getDocs(collection(db, "online_orders"));
      for (const d of onlineSnap.docs) {
        if (d.data().adminUid === adminUid) await deleteDoc(d.ref);
      }

      // 5. Zera o estoque e a data de todos os Cookies do Catálogo!
      const prodSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      for (const d of prodSnap.docs) {
        await updateDoc(d.ref, { stock: 0, nextBatchDate: '' });
      }

      alert("✅ Limpeza Concluída! O sistema está pronto para produção real.");
      window.location.reload(); // Recarrega a página pra limpar a memória visual
    } catch (error) {
      console.error(error);
      alert("Erro ao limpar dados.");
    } finally {
      setIsResetting(false);
    }
  };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Visão Geral
        </h1>
        <p className="text-sm text-gray-500">Acompanhe a saúde real da sua loja.</p>
      </div>

      {/* MÉTRICAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-green-100 text-green-600 rounded-xl"><DollarSign size={24} /></div>
          <div><p className="text-sm text-gray-500">Faturamento</p><p className="text-2xl font-black text-gray-800 dark:text-white">R$ {metrics.revenue.toFixed(2)}</p></div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-brand/20 text-brand-dark rounded-xl"><Cookie size={24} /></div>
          <div><p className="text-sm text-gray-500">Vendas</p><p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.salesCount} Pedidos</p></div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-blue-100 text-blue-600 rounded-xl"><Users size={24} /></div>
          <div><p className="text-sm text-gray-500">Clientes</p><p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.customersCount} Clientes</p></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* METAS */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card>
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Acompanhamento de Metas</h3>
              {isEditingGoals ? (
                <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"><Check size={16} /> Salvar</button>
              ) : (
                <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand"><Edit2 size={16} /> Editar</button>
              )}
            </div>
            <div className="mb-4">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Meta Diária {isEditingGoals ? <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/> : `(R$ ${goals.daily})`}</span>
                 <span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-brand transition-all" style={{width:`${salesPercentDaily}%`}}></div></div>
            </div>
            <div>
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Meta Semanal {isEditingGoals ? <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/> : `(R$ ${goals.weekly})`}</span>
                 <span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-blue-500 transition-all" style={{width:`${salesPercentWeekly}%`}}></div></div>
            </div>
          </Card>

          {/* ÁREA DE PERIGO */}
          <div className="mt-8 border-t border-red-200 dark:border-red-900/30 pt-8">
            <button 
              onClick={handleFactoryReset} 
              disabled={isResetting}
              className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100"
            >
              <AlertOctagon size={14} />
              {isResetting ? 'Zerando sistema...' : 'Limpar Dados de Teste (Zerar Estoque e Faturamento)'}
            </button>
          </div>
        </div>

        {/* VENDA RÁPIDA SUPER DESTACADA */}
        <Card className="bg-gradient-to-br from-brand to-brand-dark border-none shadow-lg text-yellow-900 h-max">
          <h3 className="text-xl font-black flex items-center gap-2 mb-4 text-yellow-950">
            <Zap size={24} /> VENDA RÁPIDA
          </h3>
          <form onSubmit={handleQuickSale} className="flex flex-col gap-3 bg-white/30 dark:bg-black/20 p-4 rounded-xl backdrop-blur-md">
            
            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-yellow-950 dark:text-yellow-100">Data da Venda</label>
              <input required type="date" value={quickSale.date} onChange={e => setQuickSale({...quickSale, date: e.target.value})} className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none shadow-sm" />
            </div>
            
            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-yellow-950 dark:text-yellow-100">Produto</label>
              <select required className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none shadow-sm" value={quickSale.productId} onChange={e => setQuickSale({...quickSale, productId: e.target.value})}>
                <option value="">Selecione um cookie...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-yellow-950 dark:text-yellow-100">Quantidade</label>
              <input required type="number" min="1" value={quickSale.quantity} onChange={e => setQuickSale({...quickSale, quantity: e.target.value})} className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none shadow-sm" />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-yellow-950 dark:text-yellow-100">Nome do Cliente</label>
              <input type="text" placeholder="Ex: João" value={quickSale.customerName} onChange={e => setQuickSale({...quickSale, customerName: e.target.value})} className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none shadow-sm" />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-yellow-950 dark:text-yellow-100">Quem Indicou?</label>
              <input type="text" placeholder="Opcional" value={quickSale.referredBy} onChange={e => setQuickSale({...quickSale, referredBy: e.target.value})} className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none shadow-sm" />
            </div>
            
            <Button type="submit" disabled={isSelling} className="mt-4 bg-yellow-900 text-brand hover:bg-yellow-950 dark:bg-yellow-100 dark:text-yellow-900 dark:hover:bg-white font-black text-lg h-12 shadow-xl border-none">
              {isSelling ? 'Lançando...' : '💰 REGISTRAR VENDA'}
            </Button>
          </form>
        </Card>

      </div>
    </div>
  );
};
