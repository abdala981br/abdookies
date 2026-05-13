import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, TrendingDown, Check, Edit2, Crown, AlertOctagon, Pin, Clock, AlertTriangle, Receipt, FileText, ArrowUpRight, ArrowDownRight, ExternalLink, Award, PackageSearch } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; 
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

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
  
  // MODAIS ANALÍTICOS
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false); 
  const [isItemsOpen, setIsItemsOpen] = useState(false); // NOVO: Modal de Itens!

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
    const confirm1 = window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, faturamento, clientes e pedidos pendentes. Deseja continuar?");
    if (!confirm1) return;
    const confirm2 = window.prompt("Digite 'BETA' em maiúsculo para confirmar a exclusão de todo o histórico:");
    if (confirm2 !== 'BETA') return alert("Operação cancelada.");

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
          <button onClick={() => setTimeFilter('7days')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === '7days' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>7 Dias</button>
          <button onClick={() => setTimeFilter('month')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'month' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Este Mês</button>
          <button onClick={() => setTimeFilter('all')} className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${timeFilter === 'all' ? 'bg-brand text-yellow-900 shadow' : 'text-gray-500 hover:text-gray-800 dark:hover:text-white'}`}>Tudo</button>
        </div>
      </div>

      {/* MÉTRICAS PRINCIPAIS CLICÁVEIS */}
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
            <div className="flex gap-2 mt-1">
              <span className="text-[10px] text-red-600 font-bold bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded" title="Soma de Embalagens, Impostos, etc">
                Despesas: - R$ {metrics.expenses?.toFixed(2) || '0.00'}
              </span>
            </div>
          </Card>
        </button>

        {/* O CARD DE ITENS AGORA ABRE A GAVETA! */}
        <button onClick={() => setIsItemsOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-orange-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><Cookie size={20} className="text-orange-500" /><p className="text-sm font-bold text-gray-500">Itens Vendidos</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white">{metrics.itemsSold} un.</p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><PackageSearch size={10}/> Ver Composição</p>
          </Card>
        </button>

        <button onClick={() => setIsLoyaltyOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-blue-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><Users size={20} className="text-blue-600" /><p className="text-sm font-bold text-gray-500">Fidelidade Total</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white">{metrics.loyalCustomersPercent.toFixed(0)}%</p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><ExternalLink size={10}/> Ver Ranking Clientes</p>
          </Card>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card className="bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
            <h3 className="text-lg font-bold text-red-800 dark:text-red-400 flex items-center gap-2 mb-4"><Receipt size={20} /> Lançar Despesa Extra</h3>
            <p className="text-xs text-red-600/70 dark:text-red-400/70 mb-4 italic">Não lance o valor das massas aqui (o sistema já desconta elas sozinho na venda). Lance apenas caixinhas, adesivos, fitas, gasolina e gastos não previstos na receita!</p>
            <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1"><Input required type="text" placeholder="Descrição (Ex: 100 Caixinhas)" value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-32"><Input required type="number" step="0.01" placeholder="R$ Valor" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-40"><Input required type="date" value={expenseForm.date} onChange={e => setExpenseForm({...expenseForm, date: e.target.value})} className="bg-white dark:bg-gray-800 text-xs" /></div>
              <Button type="submit" disabled={isAddingExpense} className="bg-red-600 hover:bg-red-700 h-[42px] mt-1 sm:mt-0">Descontar do Lucro</Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6"><Crown className="text-brand" /> Produtos Campeões</h3>
              <div className="flex flex-col gap-4">
                {metrics.topProducts.length === 0 ? <p className="text-gray-500">Nenhuma venda registrada.</p> : 
                  metrics.topProducts.slice(0, 4).map((prod, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 last:border-0">
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-brand/20 text-brand-dark flex items-center justify-center font-black">{index + 1}º</div>
                        <div><p className="font-bold text-sm text-gray-800 dark:text-white">{prod.name}</p></div>
                      </div>
                      <div className="text-right"><p className="font-black text-green-600 dark:text-green-400 text-sm">R$ {prod.profit.toFixed(2)}</p></div>
                    </div>
                  ))}
              </div>
            </Card>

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
                <p className="text-[10px] text-gray-500 mt-1 italic">Se o ritmo de vendas atual for mantido pelas próximas 4 semanas.</p>
              </div>
            </Card>
          </div>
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
          <div className="border-t border-red-200 dark:border-red-900/30 pt-6 flex justify-center">
            <button onClick={handleFactoryReset} disabled={isResetting} className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100"><AlertOctagon size={14} /> {isResetting ? 'Limpando banco...' : 'Factory Reset (Limpar Vendas/Estoque)'}</button>
          </div>
        </div>
      </div>

      {/* EXTRATO FINANCEIRO (DRE) DETALHADO */}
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
                    <span className="text-[10px] text-gray-500">{t.date?.split('T')[0].split('-').reverse().join('/')}</span>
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

      {/* NOVO: DETALHAMENTO DE ITENS VENDIDOS */}
      <Modal isOpen={isItemsOpen} onClose={() => setIsItemsOpen(false)} title={`Composição de Vendas (${timeFilter === 'month' ? 'Este Mês' : timeFilter === '7days' ? '7 Dias' : 'Tudo'})`}>
        <div className="flex flex-col gap-4">
          <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl flex justify-between items-center mb-2 border border-orange-200 dark:border-orange-800/50">
            <span className="font-bold text-orange-900 dark:text-orange-100">Total de Produtos Vendidos</span>
            <span className="text-2xl font-black text-orange-600 dark:text-orange-400">{metrics.itemsSold} un.</span>
          </div>
          <h3 className="font-bold text-gray-800 dark:text-white mt-2 border-b dark:border-gray-700 pb-2">Destrinchando os {metrics.itemsSold} itens:</h3>
          <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
            {metrics.topProducts?.length === 0 ? <p className="text-sm text-gray-500">Nenhum cookie vendido no período.</p> : 
              metrics.topProducts?.map((prod, idx) => (
                <div key={idx} className="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <Cookie size={16} className="text-orange-400"/>
                    <span className="font-bold text-sm text-gray-800 dark:text-white">{prod.name}</span>
                  </div>
                  <span className="font-black text-brand-dark text-lg">{prod.units}x</span>
                </div>
              ))
            }
          </div>
        </div>
      </Modal>

      {/* RELATÓRIO DE FIDELIDADE (CRM) */}
      <Modal isOpen={isLoyaltyOpen} onClose={() => setIsLoyaltyOpen(false)} title={`Inteligência de Clientes (${timeFilter === 'month' ? 'Este Mês' : timeFilter === '7days' ? '7 Dias' : 'Tudo'})`}>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
            <h3 className="font-bold text-gray-700 dark:text-gray-300 text-sm">Composição da Base</h3>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-blue-600">{metrics.loyalCustomersPercent.toFixed(0)}% Recorrentes</span>
              <span className="text-brand-dark">{100 - metrics.loyalCustomersPercent.toFixed(0)}% Novos</span>
            </div>
            <div className="w-full h-4 rounded-full overflow-hidden flex">
              <div className="h-full bg-blue-500 transition-all" style={{width: `${metrics.loyalCustomersPercent}%`}}></div>
              <div className="h-full bg-brand transition-all" style={{width: `${100 - metrics.loyalCustomersPercent}%`}}></div>
            </div>
          </div>
          <div>
            <h3 className="font-bold text-gray-800 dark:text-white mb-3 border-b dark:border-gray-700 pb-2 flex items-center gap-2"><Award size={18} className="text-brand-dark"/> Ranking: Top Clientes (Fiéis)</h3>
            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-2">
              {metrics.topCustomers?.length === 0 ? <p className="text-sm text-gray-500">Nenhum cliente ativo.</p> : 
                metrics.topCustomers?.map((c, i) => (
                  <div key={i} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-3 rounded-lg flex justify-between items-center shadow-sm">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2"><span className="w-5 h-5 bg-brand-light/30 text-brand-dark flex items-center justify-center rounded-full text-[10px] font-black">{i + 1}º</span><span className="font-bold text-sm text-gray-800 dark:text-white">{c.name}</span></div>
                      <div className="pl-7 mt-1 flex gap-3 text-[10px] text-gray-500"><span>{c.purchases} Pedidos</span><span>Último: {c.lastPurchase?.split('T')[0].split('-').reverse().join('/')}</span></div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-black text-green-600 dark:text-green-500 text-sm">LTV: R$ {c.totalSpent.toFixed(2)}</span>
                      <button onClick={() => navigate(`/admin/customers?dossier=${encodeURIComponent(c.name)}`)} className="text-[10px] bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 text-blue-600 px-2 py-1 rounded font-bold transition-colors">Ver Perfil</button>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      </Modal>

    </div>
  );
};
