import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, Check, Edit2, Crown, AlertOctagon } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { Card } from '../../components/ui/Card';

export const Dashboard = () => {
  const { metrics, fetchMetrics, loading } = useDashboard();
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });
  
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => { fetchMetrics(); }, [fetchMetrics]);

  const handleSaveGoals = () => {
    localStorage.setItem('abdookies_goals', JSON.stringify(goals));
    setIsEditingGoals(false);
  };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;
  const monthlyProjection = metrics.revenue * 4; // Projeção Básica Mensal

  // O BOTÃO VERMELHO DO PÂNICO (FACTORY RESET)
  const handleFactoryReset = async () => {
    const confirm1 = window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, faturamento, clientes e pedidos pendentes. O seu catálogo e receitas continuarão intactos. Deseja continuar?");
    if (!confirm1) return;
    
    const confirm2 = window.prompt("Digite 'ZERAR' em maiúsculo para confirmar a exclusão de todo o histórico:");
    if (confirm2 !== 'ZERAR') return alert("Operação cancelada.");

    setIsResetting(true);
    const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

    try {
      // 1. Deleta Vendas
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      for (const d of salesSnap.docs) await deleteDoc(d.ref);

      // 2. Deleta Clientes
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      for (const d of customersSnap.docs) await deleteDoc(d.ref);

      // 3. Deleta Pendentes
      const resSnap = await getDocs(collection(db, `admins/${adminUid}/reservations`));
      for (const d of resSnap.docs) await deleteDoc(d.ref);

      // 4. Deleta Pedidos do Site
      const onlineSnap = await getDocs(collection(db, "online_orders"));
      for (const d of onlineSnap.docs) {
        if (d.data().adminUid === adminUid) await deleteDoc(d.ref);
      }

      // 5. Zera Estoque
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

  if (loading) return <div className="text-center py-20 text-gray-500 animate-pulse font-bold">Calculando Inteligência de Dados...</div>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Inteligência & Dados (BI)
        </h1>
        <p className="text-sm text-gray-500">Acompanhe métricas avançadas de lucro e comportamento.</p>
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
          <p className="text-xs text-green-600 font-bold mt-1 bg-green-50 dark:bg-green-900/20 w-max px-2 py-0.5 rounded">Margem: ~60%</p>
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
        
        {/* RANKING DE PRODUTOS */}
        <Card className="lg:col-span-2">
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

        {/* METAS E PROJEÇÕES */}
        <div className="flex flex-col gap-6">
          <Card>
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Metas & Ritmo</h3>
              {isEditingGoals ? (
                <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-2 py-1 rounded"><Check size={16} /></button>
              ) : (
                <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand"><Edit2 size={16} /></button>
              )}
            </div>
            
            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Diária {isEditingGoals && <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-16 px-1 text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/>}</span>
                 <span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
               </div>
               <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-brand rounded-full transition-all" style={{width:`${salesPercentDaily}%`}}></div></div>
            </div>

            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
                 <span>Semanal {isEditingGoals && <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-16 px-1 text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/>}</span>
                 <span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
               </div>
               <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-blue-500 rounded-full transition-all" style={{width:`${salesPercentWeekly}%`}}></div></div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-center border border-blue-100 dark:border-blue-800/50">
              <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider mb-1">Projeção do Mês</p>
              <p className="text-2xl font-black text-blue-800 dark:text-blue-300">R$ {monthlyProjection.toFixed(2)}</p>
              <p className="text-[10px] text-gray-500 mt-1 italic">Se o ritmo atual se mantiver.</p>
            </div>
          </Card>

          {/* O BOTÃO VERMELHO ESCONDIDO NO FINAL DA PÁGINA */}
          <div className="mt-2 border-t border-red-200 dark:border-red-900/30 pt-6 flex justify-center">
            <button 
              onClick={handleFactoryReset} 
              disabled={isResetting}
              className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100"
            >
              <AlertOctagon size={14} />
              {isResetting ? 'Limpando banco de dados...' : 'Limpar Dados de Teste (Factory Reset)'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
