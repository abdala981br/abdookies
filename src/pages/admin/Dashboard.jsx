import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, TrendingDown, Check, Edit2, Crown, AlertOctagon, Pin, Clock, AlertTriangle, Receipt, Zap } from 'lucide-react';
import { collection, getDocs, deleteDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; 
import { useCatalog } from '../../hooks/useCatalog'; 
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const Dashboard = () => {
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

  // ESTADOS DA NOVA DESPESA
  const todayStr = new Date().toISOString().split('T')[0];
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', date: todayStr });
  const [isAddingExpense, setIsAddingExpense] = useState(false);

  // ESTADOS DA VENDA RÁPIDA
  const [quickSale, setQuickSale] = useState({ date: todayStr, productId: '', quantity: 1, customerName: '', referredBy: '' });
  const [isSelling, setIsSelling] = useState(false);

  useEffect(() => { 
    fetchMetrics(timeFilter); 
    fetchPendingOrders(); 
    fetchProducts(); 
  }, [fetchMetrics, fetchPendingOrders, fetchProducts, timeFilter]);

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
      total: totalPrice, type: 'quick_sale', date: quickSale.date
    });

    setQuickSale({ date: todayStr, productId: '', quantity: 1, customerName: '', referredBy: '' });
    await fetchMetrics(timeFilter);
    setIsSelling(false);
    alert("🔥 Venda rápida lançada com sucesso!");
  };

  const handleFactoryReset = async () => {
    if (!window.confirm("⚠️ ATENÇÃO: Isso vai ZERAR todas as vendas, clientes, pedidos e DESPESAS. Deseja continuar?")) return;
    if (window.prompt("Digite 'ZERAR' para confirmar:") !== 'ZERAR') return alert("Cancelado.");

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

      alert("✅ Limpeza Concluída!");
      window.location.reload(); 
    } catch (error) { alert("Erro ao limpar dados."); } 
    finally { setIsResetting(false); }
  };

  const isAutoPinned = (orderDate) => {
    if (!orderDate) return false;
    const diffDays = Math.ceil((new Date(orderDate) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 2;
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
        <Card className="flex flex-col justify-between p-5 border-t-4 border-green-500">
          <div className="flex items-center gap-3 mb-2"><DollarSign size={20} className="text-green-600" /><p className="text-sm font-bold text-gray-500">Faturamento Bruto</p></div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `R$ ${metrics.revenue.toFixed(2)}`}</p>
        </Card>
        
        <Card className={`flex flex-col justify-between p-5 border-t-4 ${metrics.profit >= 0 ? 'border-brand-dark' : 'border-red-500'}`}>
          <div className="flex items-center gap-3 mb-2">
            {metrics.profit >= 0 ? <TrendingUp size={20} className="text-brand-dark" /> : <TrendingDown size={20} className="text-red-500" />}
            <p className="text-sm font-bold text-gray-500">Lucro Líquido Real</p>
          </div>
          <p className={`text-3xl font-black ${metrics.profit >= 0 ? 'text-gray-800 dark:text-white' : 'text-red-600 dark:text-red-400'}`}>
            {loading ? '...' : `${metrics.profit < 0 ? '-' : ''}R$ ${Math.abs(metrics.profit).toFixed(2)}`}
          </p>
          <div className="flex gap-2 mt-1">
            <span className="text-[10px] text-red-600 font-bold bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded" title="Soma de Embalagens, Impostos, etc">
              Despesas Extras: - R$ {metrics.expenses?.toFixed(2) || '0.00'}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-orange-500">
          <div className="flex items-center gap-3 mb-2"><Cookie size={20} className="text-orange-500" /><p className="text-sm font-bold text-gray-500">Itens Vendidos</p></div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `${metrics.itemsSold} un.`}</p>
        </Card>

        <Card className="flex flex-col justify-between p-5 border-t-4 border-blue-500">
          <div className="flex items-center gap-3 mb-2"><Users size={20} className="text-blue-600" /><p className="text-sm font-bold text-gray-500">Fidelidade Total</p></div>
          <p className="text-3xl font-black text-gray-800 dark:text-white">{loading ? '...' : `${metrics.loyalCustomersPercent.toFixed(0)}%`}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUNA ESQUERDA: DESPESAS E METAS */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* LANÇAMENTO RÁPIDO VOLTOU! */}
            <Card className="bg-gradient-to-br from-brand to-brand-dark border-none shadow-lg text-yellow-900">
              <h3 className="text-lg font-black flex items-center gap-2 mb-4 text-yellow-950">
                <Zap size={20} /> Venda Rápida
              </h3>
              <form onSubmit={handleQuickSale} className="flex flex-col gap-3 bg-white/30 dark:bg-black/20 p-4 rounded-xl backdrop-blur-md">
                <div className="flex gap-2">
                  <input required type="date" value={quickSale.date} onChange={e => setQuickSale({...quickSale, date: e.target.value})} className="w-1/2 p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none text-xs" />
                  <input required type="number" min="1" placeholder="Qtd." value={quickSale.quantity} onChange={e => setQuickSale({...quickSale, quantity: e.target.value})} className="w-1/2 p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none text-xs" />
                </div>
                <select required className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none text-sm" value={quickSale.productId} onChange={e => setQuickSale({...quickSale, productId: e.target.value})}>
                  <option value="">Selecione um cookie...</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
                </select>
                <div className="flex gap-2">
                  <input type="text" placeholder="Cliente" value={quickSale.customerName} onChange={e => setQuickSale({...quickSale, customerName: e.target.value})} className="w-1/2 p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none text-xs" />
                  <input type="text" placeholder="Indicação" value={quickSale.referredBy} onChange={e => setQuickSale({...quickSale, referredBy: e.target.value})} className="w-1/2 p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none border-none text-xs" />
                </div>
                <Button type="submit" disabled={isSelling} className="mt-2 bg-yellow-900 text-brand hover:bg-yellow-950 dark:bg-yellow-100 dark:text-yellow-900 dark:hover:bg-white font-black h-10 shadow-xl border-none">
                  {isSelling ? '...' : '💰 REGISTRAR VENDA'}
                </Button>
              </form>
            </Card>

            {/* LANÇAMENTO DE DESPESAS */}
            <Card className="bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30">
              <h3 className="text-lg font-bold text-red-800 dark:text-red-400 flex items-center gap-2 mb-4">
                <Receipt size={20} /> Lançar Despesa
              </h3>
              <p className="text-xs text-red-600/70 dark:text-red-400/70 mb-4 italic">
                Caixinhas, adesivos, gás... Descontará do lucro líquido.
              </p>
              <form onSubmit={handleAddExpense} className="flex flex-col gap-3">
                <Input required type="text" placeholder="Ex: Embalagens" value={expenseForm.description} onChange={e => setExpenseForm({...expenseForm, description: e.target.value})} className="bg-white dark:bg-gray-800 text-sm" />
                <div className="flex gap-2">
                  <Input required type="number" step="0.01" placeholder="R$ Valor" value={expenseForm.amount} onChange={e => setExpenseForm({...expenseForm, amount: e.target.value})} className="bg-white dark:bg-gray-800 text-sm w-1/2" />
                  <Input required type="date" value={expenseForm.date} onChange={e => setExpenseForm({...expenseForm, date: e.target.value})} className="bg-white dark:bg-gray-800 text-xs w-1/2" />
                </div>
                <Button type="submit" disabled={isAddingExpense} className="bg-red-600 hover:bg-red-700 h-10 mt-2">
                  {isAddingExpense ? '...' : 'Descontar do Lucro'}
                </Button>
              </form>
            </Card>
          </div>

          <Card>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-6"><Crown className="text-brand" /> Produtos Campeões</h3>
            <div className="flex flex-col gap-4">
              {metrics.topProducts.length === 0 ? <p className="text-gray-500">Nenhuma venda registrada.</p> : 
                metrics.topProducts.slice(0, 4).map((prod, index) => (
                  <div key={index} className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 last:border-0">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-brand/20 text-brand-dark flex items-center justify-center font-black">{index + 1}º</div>
                      <div><p className="font-bold text-gray-800 dark:text-white">{prod.name}</p><p className="text-xs text-gray-500">{prod.units} unidades vendidas</p></div>
                    </div>
                    <div className="text-right"><p className="font-black text-green-600 dark:text-green-400">R$ {prod.profit.toFixed(2)}</p><p className="text-[10px] text-gray-400 uppercase">Margem em Vendas</p></div>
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
            </div>
          </Card>
        </div>

        {/* COLUNA DIREITA: O MURAL DE POST-ITS */}
        <div className="flex flex-col gap-6">
          <Card className="bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-700/50 shadow-sm h-full">
            <h3 className="text-lg font-black text-yellow-800 dark:text-yellow-500 flex items-center gap-2 mb-4 border-b border-yellow-200 dark:border-yellow-700/50 pb-2">
              <Pin size={20} className="text-yellow-600" fill="currentColor" /> Mural de Urgências
            </h3>
            <p className="text-xs text-yellow-700/60 dark:text-yellow-600 mb-4 italic">Pedidos pinados ou vencendo em 48h aparecerão aqui.</p>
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
            <button onClick={handleFactoryReset} disabled={isResetting} className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition opacity-50 hover:opacity-100"><AlertOctagon size={14} /> {isResetting ? 'Limpando banco...' : 'Factory Reset'}</button>
          </div>
        </div>
      </div>
    </div>
  );
};
