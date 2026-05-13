import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // NOVO: Para teletransportar de tela!
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, TrendingDown, Check, Edit2, Crown, AlertOctagon, Pin, Clock, AlertTriangle, Receipt, FileText, ArrowUpRight, ArrowDownRight, ExternalLink, Award } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; 
import { useCatalog } from '../../hooks/useCatalog'; 
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

export const Dashboard = () => {
  const navigate = useNavigate(); // Habilita o redirecionamento de tela
  const [timeFilter, setTimeFilter] = useState('month'); 
  const { metrics, fetchMetrics, loading } = useDashboard();
  const { pendingOrders, fetchPendingOrders, registerSale } = useOperations(); 
  const { products, fetchProducts } = useCatalog();
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });
  
  const [isResetting, setIsResetting] = useState(false);
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false); // Modal de Clientes!

  const todayStr = new Date().toISOString().split('T')[0];
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', date: todayStr });
  const [isAddingExpense, setIsAddingExpense] = useState(false);

  useEffect(() => { fetchMetrics(timeFilter); fetchPendingOrders(); fetchProducts(); }, [fetchMetrics, fetchPendingOrders, fetchProducts, timeFilter]);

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
    if (!window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, clientes, pedidos pendentes, despesas E ZERAR os estoques atuais de ingredientes. Deseja continuar?")) return;
    if (window.prompt("Digite 'BETA' para confirmar a limpeza total:") !== 'BETA') return alert("Cancelado.");

    setIsResetting(true);
    const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
    try {
      // 1. Zera Vendas
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      for (const d of salesSnap.docs) await deleteDoc(d.ref);
      
      // 2. Zera Clientes e Históricos
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      for (const d of customersSnap.docs) await deleteDoc(d.ref);
      
      // 3. Zera Pedidos Manuais Pendentes
      const resSnap = await getDocs(collection(db, `admins/${adminUid}/reservations`));
      for (const d of resSnap.docs) await deleteDoc(d.ref);
      
      // 4. Zera Pedidos do Site (Loja Online)
      const onlineSnap = await getDocs(collection(db, "online_orders"));
      for (const d of onlineSnap.docs) if (d.data().adminUid === adminUid) await deleteDoc(d.ref);
      
      // 5. Zera Despesas
      const expSnap = await getDocs(collection(db, `admins/${adminUid}/expenses`));
      for (const d of expSnap.docs) await deleteDoc(d.ref);
      
      // 6. ZERA A VITRINE DE COOKIES (Zera o estoque Livre e Apaga a Fornada)
      const prodSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      for (const d of prodSnap.docs) await updateDoc(d.ref, { stock: 0, nextBatchDate: '' });

      // 7. NOVO: ZERA O ESTOQUE DOS INGREDIENTES (Apenas a quantidade vira 0, ele não apaga a farinha)
      const ingSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));
      for (const d of ingSnap.docs) await updateDoc(d.ref, { currentStock: 0 });

      alert("🧹 Tudo Zerado e Brilhando! Bem-vindo ao Lançamento Beta!");
      window.location.reload(); 
    } catch (error) { alert("Erro ao limpar dados."); } 
    finally { setIsResetting(false); }
  };

  const urgentOrders = pendingOrders.filter(o => o.isPinned || isAutoPinned(o.customerInfo?.date || o.date)).sort((a, b) => (a.customerInfo?.date || a.date || '').localeCompare(b.customerInfo?.date || b.date || ''));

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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => setIsStatementOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-green-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><DollarSign size={20} className="text-green-600" /><p className="text-sm font-bold text-gray-500">Faturamento Bruto</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `R$ ${metrics.revenue.toFixed(2)}`}</p>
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
              {loading ? '...' : `${metrics.profit < 0 ? '-' : ''}R$ ${Math.abs(metrics.profit).toFixed(2)}`}
            </p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><FileText size={10}/> Ver Extrato Banco</p>
          </Card>
        </button>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-orange-500">
          <div className="flex items-center gap-3 mb-2"><Cookie size={20} className="text-orange-500" /><p className="text-sm font-bold text-gray-500">Itens Vendidos</p></div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `${metrics.itemsSold} un.`}</p>
        </Card>

        {/* CARTÃO DE FIDELIDADE (AGORA É CLICÁVEL E ABRE RELATÓRIO) */}
        <button onClick={() => setIsLoyaltyOpen(true)} className="text-left hover:scale-[1.02] transition-transform">
          <Card className="flex flex-col justify-between p-5 border-t-4 border-blue-500 h-full cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80">
            <div className="flex items-center gap-3 mb-2"><Users size={20} className="text-blue-600" /><p className="text-sm font-bold text-gray-500">Fidelidade Total</p></div>
            <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `${metrics.loyalCustomersPercent.toFixed(0)}%`}</p>
            <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1"><ExternalLink size={10}/> Ver Ranking Clientes</p>
          </Card>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card className="bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
            <h3 className="text-lg font-bold text-red-800 dark:text-red-400 flex items-center gap-2 mb-4">
              <Receipt size={20} /> Lançar Despesa Extra
            </h3>
            <p className="text-xs text-red-600/70 dark:text-red-400/70 mb-4 italic">Não lance o valor das massas aqui. Lance apenas embalagens, gasolina, etc!</p>
            <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1"><Input required type="text" placeholder="Descrição (Ex: Caixinhas)" value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-32"><Input required type="number" step="0.01" placeholder="R$ Valor" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" /></div>
              <div className="w-full sm:w-40"><Input required type="date" value={expenseForm.date} onChange={e => setExpenseForm({...expenseForm, date: e.target.value})} className="bg-white dark:bg-gray-800 text-xs" /></div>
              <Button type="submit" disabled={isAddingExpense} className="bg-red-600 hover:bg-red-700 h-[42px] mt-1 sm:mt-0">Descontar</Button>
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
            </Card>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <Card className="bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-700/50 shadow-sm h-full">
            <h3 className="text-lg font-black text-yellow-800 dark:text-yellow-500 flex items-center gap-2 mb-4 border-b border-yellow-200 dark:border-yellow-700/50 pb-2">
              <Pin size={20} className="text-yellow-600" fill="currentColor" /> Mural de Urgências
            </h3>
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
            {metrics.transactions.length === 0 ? <p className="text-sm text-gray-500">Nenhuma transação no período.</p> : 
              metrics.transactions.map((t) => (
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

      {/* RELATÓRIO DE FIDELIDADE & CRM */}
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
            <p className="text-[10px] text-gray-500 text-center mt-2 italic">A taxa ideal de recorrência no ramo de docerias é acima de 25%.</p>
          </div>

          <div>
            <h3 className="font-bold text-gray-800 dark:text-white mb-3 border-b dark:border-gray-700 pb-2 flex items-center gap-2">
              <Award size={18} className="text-brand-dark"/> Ranking: Top Clientes (Fiéis)
            </h3>
            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-2">
              {metrics.topCustomers.length === 0 ? <p className="text-sm text-gray-500">Nenhum cliente ativo no período.</p> : 
                metrics.topCustomers.map((c, i) => (
                  <div key={i} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-3 rounded-lg flex justify-between items-center shadow-sm">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-brand-light/30 text-brand-dark flex items-center justify-center rounded-full text-[10px] font-black">{i + 1}º</span>
                        <span className="font-bold text-sm text-gray-800 dark:text-white">{c.name}</span>
                      </div>
                      <div className="pl-7 mt-1 flex gap-3 text-[10px] text-gray-500">
                        <span>{c.purchases} Pedidos</span>
                        <span>Último: {c.lastPurchase?.split('T')[0].split('-').reverse().join('/')}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-black text-green-600 dark:text-green-500 text-sm">LTV: R$ {c.totalSpent.toFixed(2)}</span>
                      
                      {/* O BOTÃO MÁGICO DE TELETRANSPORTE PRO DOSSIÊ */}
                      <button onClick={() => navigate(`/admin/customers?dossier=${encodeURIComponent(c.name)}`)} className="text-[10px] bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 text-blue-600 px-2 py-1 rounded font-bold transition-colors">
                        Ver Perfil
                      </button>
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
