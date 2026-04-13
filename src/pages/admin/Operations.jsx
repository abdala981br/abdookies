import React, { useEffect, useState } from 'react';
import { Store, ShoppingCart, Clock, CheckCircle, Plus, Trash2, Search, FileText, Package } from 'lucide-react';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog';
import { useCustomers } from '../../hooks/useCustomers';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const Operations = () => {
  const { pendingOrders, fetchPendingOrders, registerSale, completeOrder, addManualOrder, deleteOrder } = useOperations();
  const { products, fetchProducts } = useCatalog();
  const { trackCustomerPurchase } = useCustomers();
  
  const [activeTab, setActiveTab] = useState('pdv');
  
  // ESTADOS DO PDV AVANÇADO
  const [pdvCart, setPdvCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [pdvNotes, setPdvNotes] = useState('');
  
  // Modal de Adicionar Item ao PDV
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({ productId: '', quantity: 1 });

  // Modal e Filtros de Pendentes
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [manualOrder, setManualOrder] = useState({ customerName: '', date: '', productId: '', quantity: 1, referredBy: '' });
  const [filterDate, setFilterDate] = useState('');
  
  useEffect(() => { fetchPendingOrders(); fetchProducts(); }, [fetchPendingOrders, fetchProducts]);

  // PDV Lógica
  const handleAddItemToPdv = (e) => {
    e.preventDefault();
    if (!newItem.productId) return alert("Selecione um produto.");
    const product = products.find(p => p.id === newItem.productId);
    
    const existing = pdvCart.find(i => i.id === product.id);
    if (existing) {
      setPdvCart(pdvCart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + Number(newItem.quantity) } : i));
    } else {
      setPdvCart([...pdvCart, { ...product, quantity: Number(newItem.quantity) }]);
    }
    
    setNewItem({ productId: '', quantity: 1 });
    setIsAddItemModalOpen(false);
  };

  const removeFromPdv = (id) => setPdvCart(pdvCart.filter(i => i.id !== id));
  const pdvTotal = pdvCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleFinishSale = async () => {
    if (pdvCart.length === 0) return alert("Adicione itens à venda.");
    if (!customerName.trim()) return alert("O Nome do Cliente é OBRIGATÓRIO!");

    const success = await registerSale({ 
      customerName, referredBy, items: pdvCart, total: pdvTotal, notes: pdvNotes, type: 'pos' 
    });
    
    if (success) { 
      await trackCustomerPurchase(customerName, referredBy);
      setPdvCart([]); setCustomerName(''); setReferredBy(''); setPdvNotes('');
      alert("Venda registrada com sucesso!"); 
    }
  };

  // Pendentes Lógica
  const handleCompleteOrder = async (order) => {
    const name = order.customerInfo?.name || order.customerName;
    const refBy = order.customerInfo?.referredBy || order.referredBy || '';
    await completeOrder(order);
    await trackCustomerPurchase(name, refBy);
  };

  const handleAddManualOrder = async (e) => {
    e.preventDefault();
    if(!manualOrder.productId) return alert("Selecione um produto.");
    const product = products.find(p => p.id === manualOrder.productId);
    
    await addManualOrder({
      customerName: manualOrder.customerName, referredBy: manualOrder.referredBy, date: manualOrder.date,
      items: [{ ...product, quantity: Number(manualOrder.quantity) }], total: product.price * manualOrder.quantity
    });
    setIsModalOpen(false);
    setManualOrder({ customerName: '', date: '', productId: '', quantity: 1, referredBy: '' });
  };

  // RESUMO DA COZINHA (Contador de Produção Filtrada)
  const filteredOrders = pendingOrders.filter(order => filterDate === '' || (order.customerInfo?.date || order.date) === filterDate);
  const kitchenSummary = {};
  filteredOrders.forEach(order => {
    if (order.items) {
      order.items.forEach(item => {
        if(!kitchenSummary[item.name]) kitchenSummary[item.name] = 0;
        kitchenSummary[item.name] += item.quantity;
      });
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Store /> Operação & PDV</h1>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('pdv')} className={`px-4 py-2 font-bold ${activeTab === 'pdv' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><ShoppingCart size={18} className="inline mr-2" /> PDV (Venda)</button>
        <button onClick={() => setActiveTab('pending')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'pending' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Clock size={18} /> Pedidos Pendentes {pendingOrders.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingOrders.length}</span>}</button>
      </div>

      {/* TELA 1: PDV AVANÇADO */}
      {activeTab === 'pdv' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="flex flex-col gap-4">
            <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Carrinho da Venda</h2>
              <Button onClick={() => setIsAddItemModalOpen(true)} className="py-1 px-3 text-sm bg-brand-light text-yellow-900 hover:bg-brand">
                <Plus size={16}/> Adicionar Produto/Combo
              </Button>
            </div>
            
            <div className="flex flex-col gap-2 min-h-[150px] bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
              {pdvCart.length === 0 ? <p className="text-center text-gray-400 mt-10">O carrinho está vazio.</p> : pdvCart.map(item => (
                <div key={item.id} className="flex justify-between items-center bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
                  <div className="flex flex-col">
                    <span className="font-bold text-gray-800 dark:text-white">{item.quantity}x {item.name}</span>
                    <span className="text-xs text-brand-dark font-black">R$ {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                  <button onClick={() => removeFromPdv(item.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-2xl font-black mt-2 text-gray-800 dark:text-white">
              <span>Total:</span><span className="text-brand-dark">R$ {pdvTotal.toFixed(2)}</span>
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="text-lg font-bold border-b border-gray-100 dark:border-gray-700 pb-2 text-gray-800 dark:text-white">Fechamento e Cliente</h2>
            <Input required label="Nome do Cliente (OBRIGATÓRIO)" placeholder="Ex: Maria" value={customerName} onChange={e => setCustomerName(e.target.value)} className="border-brand/50" />
            <Input label="Quem Indicou? (Opcional)" placeholder="Ex: Carlos" value={referredBy} onChange={e => setReferredBy(e.target.value)} />
            
            <div className="flex flex-col gap-1">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1"><FileText size={16}/> Observações</label>
              <textarea rows={2} className="p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 outline-none focus:ring-2 focus:ring-brand" placeholder="Ex: Pagou no PIX, não quer laço na caixa..." value={pdvNotes} onChange={e => setPdvNotes(e.target.value)} />
            </div>

            <Button onClick={handleFinishSale} className="w-full h-14 text-lg mt-4 shadow-xl" disabled={pdvCart.length === 0}>
              Finalizar Venda (R$ {pdvTotal.toFixed(2)})
            </Button>
          </Card>
        </div>
      )}

      {/* TELA 2: PENDENTES E RESUMO DA COZINHA */}
      {activeTab === 'pending' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-2">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <Search size={20} className="text-gray-400" />
                <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="p-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800" />
                {filterDate && <button onClick={() => setFilterDate('')} className="text-xs text-red-500 font-bold ml-2">Limpar</button>}
              </div>
              <Button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto"><Plus size={16}/> Encomenda Manual</Button>
            </div>
            
            {filteredOrders.length === 0 ? (
              <p className="text-center py-10 text-gray-500">Nenhum pedido na data selecionada!</p>
            ) : (
              filteredOrders.map(order => (
                <Card key={order.id} className={`flex flex-col md:flex-row justify-between items-center gap-4 border-l-4 ${order.source === 'online' ? 'border-brand' : 'border-blue-500'} relative`}>
                  <button onClick={() => deleteOrder(order)} className="absolute top-2 right-2 text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                  <div className="mt-2 md:mt-0 w-full md:w-auto">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white">{order.customerInfo?.name || order.customerName}</h3>
                    <p className="text-sm text-gray-500 flex items-center gap-1"><Clock size={14} /> {order.customerInfo?.date || order.date}</p>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{order.source === 'online' ? '🌐 Pedido do Site' : '📝 Encomenda Manual'}</p>
                    
                    <div className="mt-2 pl-3 border-l-2 border-gray-200 dark:border-gray-700">
                      {order.items?.map((item, i) => <p key={i} className="text-sm text-gray-600 dark:text-gray-300">• {item.quantity}x {item.name}</p>)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 w-full md:w-auto">
                    <p className="text-lg font-black text-brand-dark">R$ {order.total.toFixed(2)}</p>
                    <Button onClick={() => handleCompleteOrder(order)} className="bg-green-500 hover:bg-green-600 shrink-0 w-full md:w-auto text-xs py-2">
                      <CheckCircle size={16} /> Entregue
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>

          <div>
            <Card className="sticky top-4 bg-brand-light/20 border-brand/30 dark:bg-brand-dark/10">
              <h2 className="text-lg font-black text-yellow-950 dark:text-brand-light border-b border-brand/20 pb-2 mb-4 flex items-center gap-2">
                <Package size={20}/> Resumo da Cozinha
              </h2>
              <p className="text-xs text-yellow-800/60 dark:text-brand/60 mb-4 italic">Total de itens que precisam ser produzidos com base no filtro atual.</p>
              
              <div className="flex flex-col gap-2">
                {Object.keys(kitchenSummary).length === 0 ? <p className="text-sm text-gray-500 font-bold">Nada a produzir!</p> : 
                  Object.keys(kitchenSummary).map(prodName => (
                    <div key={prodName} className="flex justify-between items-center bg-white/50 dark:bg-black/20 p-2 rounded border border-brand/10">
                      <span className="text-sm font-bold text-yellow-950 dark:text-gray-200">{prodName}</span>
                      <span className="font-black text-brand-dark dark:text-brand text-lg">{kitchenSummary[prodName]} un.</span>
                    </div>
                  ))
                }
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* MODAL PDV ADD ITEM */}
      <Modal isOpen={isAddItemModalOpen} onClose={() => setIsAddItemModalOpen(false)} title="Adicionar ao Carrinho">
        <form onSubmit={handleAddItemToPdv} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Produto ou Combo</label>
            <select required className="p-3 border rounded-lg dark:bg-gray-800 text-gray-900 dark:text-white" value={newItem.productId} onChange={e => setNewItem({...newItem, productId: e.target.value})}>
              <option value="">Selecione...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
            </select>
          </div>
          <Input required type="number" min="1" label="Quantidade" value={newItem.quantity} onChange={e => setNewItem({...newItem, quantity: e.target.value})} />
          <Button type="submit" className="mt-4">Adicionar</Button>
        </form>
      </Modal>

      {/* MODAL ENCOMENDA MANUAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nova Encomenda Manual">
        <form onSubmit={handleAddManualOrder} className="flex flex-col gap-4">
          <Input required label="Nome do Cliente" value={manualOrder.customerName} onChange={e => setManualOrder({...manualOrder, customerName: e.target.value})} />
          <Input label="Quem Indicou? (Opcional)" value={manualOrder.referredBy} onChange={e => setManualOrder({...manualOrder, referredBy: e.target.value})} />
          <Input required type="date" label="Data de Entrega" value={manualOrder.date} onChange={e => setManualOrder({...manualOrder, date: e.target.value})} />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Produto</label>
            <select required className="p-3 border rounded-lg dark:bg-gray-800 text-gray-900 dark:text-white" value={manualOrder.productId} onChange={e => setManualOrder({...manualOrder, productId: e.target.value})}>
              <option value="">Selecione um cookie...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
            </select>
          </div>
          <Input required type="number" min="1" label="Quantidade" value={manualOrder.quantity} onChange={e => setManualOrder({...manualOrder, quantity: e.target.value})} />
          <Button type="submit" className="mt-4">Registrar Encomenda Pendente</Button>
        </form>
      </Modal>
    </div>
  );
};
