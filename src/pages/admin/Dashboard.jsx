import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, Check, Edit2, Crown, AlertOctagon, Pin, Clock, AlertTriangle } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; 
import { Card } from '../../components/ui/Card';

export const Dashboard = () => {
  const [timeFilter, setTimeFilter] = useState('month'); 
  const { metrics, fetchMetrics, loading } = useDashboard();
  const { pendingOrders, fetchPendingOrders } = useOperations(); 
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });
  
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => { 
    fetchMetrics(timeFilter); 
    fetchPendingOrders(); 
  }, [fetchMetrics, fetchPendingOrders, timeFilter]);

  const handleSaveGoals = () => {
    localStorage.setItem('abdookies_goals', JSON.stringify(goals));
    setIsEditingGoals(false);
  };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;
  const monthlyProjection = metrics.revenue * 4; 

  const handleFactoryReset = async () => {
    const confirm1 = window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, faturamento, clientes e pedidos pendentes. Deseja continuar?");
    if (!confirm1) return;
    
    const confirm2 = window.prompt("Digite 'ZERAR' em maiúsculo para confirmar a exclusão de todo o histórico:");
    if (confirm2 !== 'ZERAR') return alert("Operação cancelada.");

    setIsResetting(true);
    const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

    try {
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      for (const d of salesSnap.docs) await deleteDoc(d.ref);

      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      for (const d of customersSnap.docs) await deleteDoc(d.ref);

      const resSnap = await getDocs(collection(db, `admins/${adminUid}/reservations`));
      for (const d of resSnap.docs) await deleteDoc(d.ref);

      const onlineSnap = await getDocs(collection(db, "online_orders"));
      for (const d of onlineSnap.docs) {
        if (d.data().adminUid === adminUid) await deleteDoc(d.ref);
      }

      const prodSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      for (const d of prodSnap.docs) {
        await updateDoc(d.ref, { stock: 0, nextBatchDate: '' });
      }

      alert("✅ Limpeza Concluída! O sistema está pronto para produção real.");
      window.location.reload(); 
    } catch (error) {
      console.error(error);
      alert("Erro ao limpar dados.");
    } finally {
      setIsResetting(false);
    }
  };

  // MATEMÁTICA DOS POST-ITS (Puxa os Pinados e os de até 48h)
  const todayStr = new Date().toISOString().split('T')[0];
  const isAutoPinned = (orderDate) => {
    if (!orderDate) return false;
    const oDate = new Date(orderDate);
    const tDate = new Date(todayStr);
    const diffDays = Math.ceil((oDate - tDate) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 2;
  };

  const urgentOrders = pendingOrders.filter(order => {
    const date = order.customerInfo?.date || order.date;
    return order.isPinned || isAutoPinned(date);
  }).sort((a, b) => {
    const dateA = a.customerInfo?.date || a.date || '9999-12-31';
    const dateB = b.customerInfo?.date || b.date || '9999-12-31';
    return dateA.localeCompare(dateB);
  });

  if (loading) return <div className="text-center py-20 text-gray-500 animate-pulse font-bold">Calculando Inteligência de Dados...</div>;

  return (
    <div className="flex flex-col gap-6">
      
      {/* CABEÇALHO COM FILTROS DE TEMPO */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <LayoutDashboard /> Visão Geral (BI)
          </h1>
          <p className="text-sm text-gray-500">Acompanhe métricas avançadas e suas urgências.</p>
        </div>

        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-sm border border-gray-200 dark:border-gray-700">
          <button onClick={() => setTimeFilter('7days')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === '7days' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>7 Dias</button>
          <button onClick={() => setTimeFilter('month')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'month' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Este Mês</button>
          <button onClick={() => setTimeFilter('all')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'all' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Tudo</button>
        </div>
      </div>

      {/* MÉTRICAS PRINCIPAIS BI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex flex-col justify-between p-5 border-t-4 border-green-500">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign size={20} className="text-green-600" />
            <p className="text-sm font-bold text-gray-500">Faturamento Bruto</p>
          </div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">R$ {metrics.revenue.toFixed(2)}</p>
        </Card>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-brand-dark">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp size={20} className="text-brand-dark" />
            <p className="text-sm font-bold text-gray-500">Lucro Estimado</p>
          </div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">R$ {metrics.profit.toFixed(2)}</p>
          <p className="text-xs text-green-600 font-bold mt-1 bg-green-50 dark:bg-green-900/20 w-max px-2 py-0.5 rounded">Margem Cruzada</p>
        </Card>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-orange-500">
          <div className="flex items-center gap-3 mb-2">
            <Cookie size={20} className="text-orange-500" />
            <p className="text-sm font-bold text-gray-500">Itens Vendidos</p>
          </div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{metrics.itemsSold} un.</p>
        </Card>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-blue-500">
          <div className="flex items-center gap-3 mb-2">
            <Users size={20} className="text-blue-600" />
            <p className="text-sm font-bold text-gray-500">Fidelidade</p>
          </div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{metrics.loyalCustomersPercent.toFixed(0)}%</p>
          <p className="text-xs text-gray-400 mt-1">Dos clientes retornam.</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUNA ESQUERDA: RANKING E METAS */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6">
              <Crown className="text-brand" /> Produtos Campeões
            </h3>
            <div className="flex flex-col gap-4">
              {metrics.topProducts.length === 0 ? <p className="text-gray-500">Nenhuma venda registrada ainda.</p> : 
                metrics.topProducts.slice(0, 4).map((prod, index) => (
                  <div key={index} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 last:border-0">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-brand/20 text-brand-dark flex items-center justify-center font-black">
                        {index + 1}º
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 dark:text-white">{prod.name}</p>
                        <p className="text-xs text-gray-500">{prod.units} unidades vendidas</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-green-600 dark:text-green-400">R$ {prod.profit.toFixed(2)}</p>
                      <p className="text-[10px] text-gray-400 uppercase">de Lucro</p>
                    </div>
                  </div>
                ))
              }
            </div>
          </Card>

          <Card>
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Metas & Ritmo</h3>
              {isEditingGoals ? (
                <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600">
                  <Check size={16} /> Salvar
                </button>
              ) : (
                <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand">
                  <Edit2 size={16} /> Editar Metas
                </button>
              )}
            </div>
            
            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Diária {isEditingGoals && <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none focus:border-brand" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/>}</span>
                 <span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-brand transition-all duration-500" style={{ width: `${salesPercentDaily}%` }}></div>
               </div>
            </div>

            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Semanal {isEditingGoals && <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none focus:border-brand" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/>}</span>
                 <span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
               </div>
               <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${salesPercentWeekly}%` }}></div>
               </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-center border border-blue-100 dark:border-blue-800/50 mt-8">
              <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider mb-1">Projeção do Mês</p>
              <p className="text-2xl font-black text-blue-800 dark:text-blue-300">R$ {monthlyProjection.toFixed(2)}</p>
              <p className="text-[10px] text-gray-500 mt-1 italic">Se o ritmo atual se mantiver.</p>
            </div>
          </Card>
        </div>

        {/* COLUNA DIREITA: O MURAL DE POST-ITS (PEDIDOS URGENTES) */}
        <div className="flex flex-col gap-6">
          <Card className="bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-700/50 shadow-sm h-full">
            <h3 className="text-lg font-black text-yellow-800 dark:text-yellow-500 flex items-center gap-2 mb-4 border-b border-yellow-200 dark:border-yellow-700/50 pb-2">
              <Pin size={20} className="text-yellow-600" fill="currentColor" /> Mural de Urgências
            </h3>
            
            <p className="text-xs text-yellow-700/60 dark:text-yellow-600 mb-4 italic">Pedidos pinados por você ou que vencem em menos de 48 horas aparecerão aqui.</p>

            <div className="flex flex-col gap-3">
              {urgentOrders.length === 0 ? <p className="text-sm font-bold text-yellow-700/50 text-center py-10">Tudo sob controle! Nenhum pedido urgente.</p> : 
                urgentOrders.map(order => {
                  const needsBefore = order.customerInfo?.needsBefore || order.customerInfo?.notes?.includes('[🚨 PRECISA ANTES DO PRAZO]');
                  const rawDate = order.customerInfo?.date || order.date;
                  const formattedDate = rawDate ? rawDate.split('-').reverse().join('/') : '';
                  return (
                    <div key={order.id} className="bg-yellow-100/50 dark:bg-yellow-800/20 p-3 rounded-lg border border-yellow-300 dark:border-yellow-600/30 shadow-sm relative">
                      {order.isPinned && <Pin size={12} className="absolute -top-1 -right-1 text-red-500 rotate-12" fill="currentColor"/>}
                      
                      <div className="flex justify-between items-start mb-1">
                        <p className="font-bold text-yellow-900 dark:text-yellow-100 text-sm truncate pr-4">{order.customerInfo?.name || order.customerName}</p>
                        {needsBefore && <AlertTriangle size={14} className="text-red-500 animate-pulse shrink-0"/>}
                      </div>
                      
                      <div className="flex items-center gap-1 text-xs font-bold text-yellow-800 dark:text-yellow-500 mb-2">
                        <Clock size={12} /> Para: {formattedDate}
                      </div>

                      <div className="pl-2 border-l-2 border-yellow-300 dark:border-yellow-700/50">
                        {order.items?.map((item, i) => <p key={i} className="text-[10px] font-bold text-yellow-800/80 dark:text-yellow-200/70">• {item.quantity}x {item.name}</p>)}
                      </div>
                    </div>
                  );
                })
              }
            </div>
          </Card>

          {/* O BOTÃO VERMELHO ESCONDIDO NO FINAL */}
          <div className="border-t border-red-200 dark:border-red-900/30 pt-6 flex justify-center">
            <button onClick={handleFactoryReset} disabled={isResetting} className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100">
              <AlertOctagon size={14} /> {isResetting ? 'Limpando banco...' : 'Factory Reset (Limpar Vendas/Estoque)'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
