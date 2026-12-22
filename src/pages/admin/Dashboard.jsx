import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, TrendingDown, Check, Edit2, Crown, AlertOctagon, Pin, Clock, AlertTriangle, Receipt, FileText, ArrowUpRight, ArrowDownRight, Award, UserPlus, HeartHandshake, Star } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; 
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const safeFormatDate = (dateData) => {
  if (!dateData) return '-';
  if (typeof dateData === 'string') return dateData.split('T')[0].split('-').reverse().join('/');
  if (dateData.toDate) {
    const d = dateData.toDate();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }
  return '-';
};

export const Dashboard = () => {
  const navigate = useNavigate();
  const [timeFilter, setTimeFilter] = useState('month'); 
  const { metrics, fetchMetrics, loading } = useDashboard();
  const { pendingOrders, fetchPendingOrders } = useOperations(); 
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });
  
  const [isResetting, setIsResetting] = useState(false);
  const [isStatementOpen, setIsStatementOpen] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', date: todayStr });
  const [isAddingExpense, setIsAddingExpense] = useState(false);

  useEffect(() => { fetchMetrics(timeFilter); fetchPendingOrders(); }, [fetchMetrics, fetchPendingOrders, timeFilter]);

  const handleSaveGoals = () => { localStorage.setItem('abdookies_goals', JSON.stringify(goals)); setIsEditingGoals(false); };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;
  const monthlyProjection = metrics.revenue * 4; 

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.description || !expenseForm.amount) return alert("Preencha a descrição e o valor.");
    setIsAddingExpense(true);
    try {
      const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
      await addDoc(collection(db, `admins/${adminUid}/expenses`), {
        description: expenseForm.description, amount: Number(expenseForm.amount), date: expenseForm.date, createdAt: serverTimestamp()
      });
      setExpenseForm({ description: '', amount: '', date: todayStr });
      alert("Despesa registrada! Lucro Líquido atualizado.");
      fetchMetrics(timeFilter);
    } catch (error) { alert("Erro ao lançar despesa."); }
    finally { setIsAddingExpense(false); }
  };

  const handleFactoryReset = async () => {
    if (!window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, faturamento, clientes e pedidos pendentes. Deseja continuar?")) return;
    if (window.prompt("Digite 'BETA' em maiúsculo para confirmar a exclusão de todo o histórico:") !== 'BETA') return alert("Operação cancelada.");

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
      for (const d of onlineSnap.docs) if (d.data().adminUid === adminUid) await deleteDoc(d.ref);
      const expSnap = await getDocs(collection(db, `admins/${adminUid}/expenses`));
      for (const d of expSnap.docs) await deleteDoc(d.ref);
      const prodSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      for (const d of prodSnap.docs) await updateDoc(d.ref, { stock: 0, nextBatchDate: '' });
      const ingSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));
      for (const d of ingSnap.docs) await updateDoc(d.ref, { currentStock: 0 });

      alert("🧹 Tudo Zerado e Brilhando! Bem-vindo ao Lançamento Beta!");
      window.location.reload(); 
    } catch (error) { alert("Erro ao limpar dados."); } 
    finally { setIsResetting(false); }
  };

  const isAutoPinned = (orderDate) => {
    if (!orderDate) return false;
    const oDate = new Date(orderDate);
    const tDate = new Date(todayStr);
    const diffDays = Math.ceil((oDate - tDate) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 2;
  };

  const urgentOrders = pendingOrders.filter(o => o.isPinned || isAutoPinned(o.customerInfo?.date || o.date)).sort((a, b) => (a.customerInfo?.date || a.date || '').localeCompare(b.customerInfo?.date || b.date || ''));

  if (loading) return <div className="text-center py-20 text-gray-500 animate-pulse font-bold">Calculando Inteligência de Dados...</div>;

  return (
    <div className="flex flex-col gap-6">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <LayoutDashboard /> Visão Geral (BI)
          </h1>
          <p className="text-sm text-gray-500">Acompanhe métricas avançadas e suas urgências.</p>
        </div>

        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 shadow-sm border border-gray-200 dark:border-gray-700">
          <button onClick={() => setTimeFilter('7days')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === '7days' ? 'bg-brand text-brand-dark shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>7 Dias</button>
          <button onClick={() => setTimeFilter('month')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'month' ? 'bg-brand text-brand-dark shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Este Mês</button>
          <button onClick={() => setTimeFilter('all')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'all' ? 'bg-brand text-brand-dark shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Tudo</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <button onClick={() => setIsStatementOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-green-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><DollarSign size={20} className="text-green-600" /><p className="text-sm font-bold text-gray-500">Faturamento Bruto</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white">R$ {metrics.revenue.toFixed(2)}</p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><FileText size={10}/> Ver Extrato Banco</p>
          </Card>
        </button>
        
        <button onClick={() => setIsStatementOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className={`flex flex-col justify-between p-5 border-t-4 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80 ${metrics.profit >= 0 ? 'border-brand-dark' : 'border-red-500'}`}>
            <div className="flex items-center gap-3 mb-2">
              {metrics.profit >= 0 ? <TrendingUp size={20} className="text-brand-dark" /> : <TrendingDown size={20} className="text-red-500" />}
              <p className="text-sm font-bold text-gray-500">Lucro Líquido Real</p>
            </div>
            <p className={`text-3xl font-black ${metrics.profit >= 0 ? 'text-gray-800 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
              {metrics.profit < 0 ? '-' : ''}R$ {Math.abs(metrics.profit).toFixed(2)}
            </p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><FileText size={10}/> Ver Extrato Banco</p>
          </Card>
        </button>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-orange-500">
          <div className="flex items-center gap-3 mb-2"><Cookie size={20} className="text-orange-500" /><p className="text-sm font-bold text-gray-500">Itens Vendidos</p></div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{metrics.itemsSold} un.</p>
        </Card>

        {/* O CARD DE CLIENTES ATIVOS COM AS 3 FAIXAS DE FIDELIDADE (%) */}
        <button onClick={() => navigate('/admin/customers')} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-purple-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><Users size={20} className="text-purple-600" /><p className="text-sm font-bold text-gray-500">Compradores Ativos</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white mb-2">{metrics.customersCount} Pessoas</p>
            
            {/* BARRA TRIPLA DE FIDELIDADE */}
            <div className="w-full h-2 rounded-full overflow-hidden flex mb-2">
              <div className="h-full bg-blue-400 transition-all" style={{width: `${metrics.loyaltyStats.newCustPercent}%`}} title="Novos (1 Compra)"></div>
              <div className="h-full bg-brand transition-all" style={{width: `${metrics.loyaltyStats.loyalPercent}%`}} title="Fiéis (2 a 4 Compras)"></div>
              <div className="h-full bg-purple-600 transition-all" style={{width: `${metrics.loyaltyStats.superLoyalPercent}%`}} title="Super Fiéis (5+ Compras)"></div>
            </div>

            <div className="flex justify-between text-[9px] font-bold uppercase tracking-wider text-gray-500">
              <span className="text-blue-500">{metrics.loyaltyStats.newCustPercent.toFixed(0)}% Novos</span>
              <span className="text-brand-dark">{metrics.loyaltyStats.loyalPercent.toFixed(0)}% Fiel</span>
              <span className="text-purple-600">{metrics.loyaltyStats.superLoyalPercent.toFixed(0)}% Super</span>
            </div>
          </Card>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card className="bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
            <h3 className="text-lg font-bold text-red-800 dark:text-red-400 flex items-center gap-2 mb-4">
              <Receipt size={20} /> Lançar Despesa Extra
            </h3>
            <p className="text-xs text-red-600/70 dark:text-red-400/70 mb-4 italic">
              Não lance o valor das massas aqui (o sistema já desconta elas sozinho na venda). Lance apenas caixinhas, adesivos, fitas, gasolina e gastos não previstos na receita!
            </p>
            <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1"><Input required type="text" placeholder="Descrição (Ex: 100 Caixinhas)" value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-32"><Input required type="number" step="0.01" placeholder="R$ Valor" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-40"><Input required type="date" value={expenseForm.date} onChange={e => setExpenseForm({...expenseForm, date: e.target.value})} className="bg-white dark:bg-gray-800 text-xs" /></div>
              <Button type="submit" disabled={isAddingExpense} className="bg-red-600 hover:bg-red-700 h-[42px] mt-1 sm:mt-0">
                {isAddingExpense ? '...' : 'Descontar do Lucro'}
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="flex flex-col">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6"><Crown className="text-brand" /> Produtos Campeões</h3>
              <div className="flex flex-col gap-4 flex-1">
                {metrics.topProducts.length === 0 ? <p className="text-xs text-gray-500">Nenhuma venda registrada.</p> : 
                  metrics.topProducts.slice(0, 3).map((prod, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-brand/20 text-brand-dark flex items-center justify-center font-black text-xs">{index + 1}º</div>
                        <div><p className="font-bold text-sm text-gray-800 dark:text-white">{prod.name}</p></div>
                      </div>
                      <div className="text-right"><p className="font-black text-green-600 dark:text-green-400 text-sm">R$ {prod.profit.toFixed(2)}</p></div>
                    </div>
                  ))}
              </div>
            </Card>

            {/* O RANKING DE CLIENTES (COM SUPER FIEL) */}
            <Card className="flex flex-col">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6"><Award className="text-blue-500" /> Melhores Clientes (LTV)</h3>
              <div className="flex flex-col gap-4 flex-1">
                {metrics.topCustomers?.length === 0 ? <p className="text-xs text-gray-500">Nenhum cliente ativo.</p> : 
                  metrics.topCustomers?.slice(0, 3).map((c, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2 last:border-0">
                      <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate(`/admin/customers?dossier=${encodeURIComponent(c.name)}`)}>
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-xs group-hover:bg-blue-600 group-hover:text-white transition-colors">{index + 1}º</div>
                        <div>
                          <p className="font-bold text-sm text-gray-800 dark:text-white group-hover:underline truncate max-w-[120px] flex items-center gap-1">
                            {c.name}
                            {c.purchases >= 5 && <Star size={10} className="text-purple-500" fill="currentColor"/>} {/* A ESTRELA DE SUPER FIEL! */}
                          </p>
                          <p className="text-[10px] text-gray-500">{c.purchases} compras</p>
                        </div>
                      </div>
                      <div className="text-right"><p className="font-black text-brand-dark text-sm">R$ {c.totalSpent.toFixed(2)}</p></div>
                    </div>
                  ))}
              </div>
              <button onClick={() => navigate('/admin/customers')} className="mt-4 text-xs font-bold text-blue-500 hover:text-blue-700 text-center w-full">Ver lista completa →</button>
            </Card>
          </div>

          <Card>
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Metas & Ritmo</h3>
              {isEditingGoals ? <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-2 py-1 rounded"><Check size={16} /></button> : <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand"><Edit2 size={16} /></button>}
            </div>
            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200"><span>Diária {isEditingGoals && <input type="number" className="border ml-2 w-16 px-1 text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/>}</span><span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span></div>
               <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-brand rounded-full transition-all" style={{width:`${salesPercentDaily}%`}}></div></div>
            </div>
            <div className="mb-6">
               <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200"><span>Semanal {isEditingGoals && <input type="number" className="border ml-2 w-16 px-1 text-gray-900 dark:text-white bg-white dark:bg-gray-800 outline-none" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/>}</span><span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span></div>
               <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-blue-500 rounded-full transition-all" style={{width:`${salesPercentWeekly}%`}}></div></div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-center border border-blue-100 dark:border-blue-800/50">
              <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider mb-1">Projeção do Mês (Faturamento)</p>
              <p className="text-2xl font-black text-blue-800 dark:text-blue-300">R$ {monthlyProjection.toFixed(2)}</p>
              <p className="text-[10px] text-gray-500 mt-1 italic">Se o ritmo atual se mantiver.</p>
            </div>
          </Card>
        </div>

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
                        <p className="font-bold text-brand-dark dark:text-yellow-100 text-sm truncate pr-4">{order.customerInfo?.name || order.customerName}</p>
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

          <div className="border-t border-red-200 dark:border-red-900/30 pt-6 flex justify-center">
            <button onClick={handleFactoryReset} disabled={isResetting} className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100">
              <AlertOctagon size={14} /> {isResetting ? 'Limpando banco...' : 'Factory Reset (Limpar Vendas/Estoque)'}
            </button>
          </div>
        </div>
      </div>

      <Modal isOpen={isStatementOpen} onClose={() => setIsStatementOpen(false)} title={`Extrato Financeiro (${timeFilter === 'month' ? 'Este Mês' : timeFilter === '7days' ? '7 Dias' : 'Tudo'})`}>
        <div className="flex flex-col gap-4">
          <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-xl flex justify-between items-center mb-2">
            <span className="font-bold text-gray-600 dark:text-gray-300">Lucro Líquido do Período</span>
            <span className={`text-2xl font-black ${metrics.profit >= 0 ? 'text-brand-dark' : 'text-red-600'}`}>R$ {metrics.profit.toFixed(2)}</span>
          </div>
          <h3 className="font-bold text-gray-800 dark:text-white mt-2 border-b dark:border-gray-700 pb-2">Movimentações</h3>
          <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
            {metrics.transactions?.length === 0 ? <p className="text-sm text-gray-500">Nenhuma transação no período.</p> : 
              metrics.transactions?.map((t) => (
                <div key={t.id} className="flex justify-between items-start border-b border-gray-100 dark:border-gray-800 py-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {t.type === 'expense' ? <ArrowDownRight size={16} className="text-red-500"/> : <ArrowUpRight size={16} className="text-green-500"/>}
                      <span className="font-bold text-gray-800 dark:text-white text-sm">{t.description}</span>
                    </div>
                    <span className="text-[10px] text-gray-500">{safeFormatDate(t.date)}</span>
                    {t.type === 'sale' && t.items && (
                      <div className="pl-6 mt-1 border-l-2 border-gray-100 dark:border-gray-800">
                        {t.items.map((i, idx) => <p key={idx} className="text-[10px] text-gray-500">• {i.quantity}x {i.name}</p>)}
                      </div>
                    )}
                  </div>
                  <span className={`font-black text-sm ${t.type === 'expense' ? 'text-red-500' : 'text-green-600'}`}>
                    {t.type === 'expense' ? '-' : '+'} R$ {t.amount.toFixed(2)}
                  </span>
                </div>
              ))
            }
          </div>
        </div>
      </Modal>
    </div>
  );
};
