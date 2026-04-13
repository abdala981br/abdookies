import React, { useEffect, useState } from 'react';
import { Store, ShoppingCart, Clock, CheckCircle, Package, Plus, Trash2 } from 'lucide-react';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog';
import { useCustomers } from '../../hooks/useCustomers'; // NOVO HOOK DE CLIENTES AQUI!
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

export const Operations = () => {
  const { pendingOrders, fetchPendingOrders, registerSale, completeOrder, addManualOrder, deleteOrder } = useOperations();
  const { products, fetchProducts } = useCatalog();
  const { trackCustomerPurchase } = useCustomers(); // IMPORTA O RASTREADOR
  
  const [activeTab, setActiveTab] = useState('pdv');
  const [pdvCart, setPdvCart] = useState([]);
  
  // NOVOS ESTADOS DO PDV
  const [customerName, setCustomerName] = useState('');
  const [referredBy, setReferredBy] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [manualOrder, setManualOrder] = useState({ customerName: '', date: '', productId: '', quantity: 1, referredBy: '' });
  
  useEffect(() => { fetchPendingOrders(); fetchProducts(); }, [fetchPendingOrders, fetchProducts]);

  const addToPdv = (product) => {
    const existing = pdvCart.find(i => i.id === product.id);
    if (existing) setPdvCart(pdvCart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    else setPdvCart([...pdvCart, { ...product, quantity: 1 }]);
  };

  const pdvTotal = pdvCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  // PDV: Agora o nome é obrigatório e joga pro CRM
  const handleFinishSale = async () => {
    if (pdvCart.length === 0) return alert("Adicione itens à venda.");
    if (!customerName.trim()) return alert("O Nome do Cliente é OBRIGATÓRIO!");

    const success = await registerSale({ customerName, referredBy, items: pdvCart, total: pdvTotal, type: 'pos' });
    if (success) { 
      await trackCustomerPurchase(customerName, referredBy); // REGISTRA O CLIENTE!
      setPdvCart([]); setCustomerName(''); setReferredBy('');
      alert("Venda registrada e cliente computado com sucesso!"); 
    }
  };

  // PENDENTES: Ao entregar pedido online, também soma no CRM
  const handleCompleteOrder = async (order) => {
    const name = order.customerInfo?.name || order.customerName;
    const refBy = order.customerInfo?.referredBy || order.referredBy || '';
    
    await completeOrder(order);
    await trackCustomerPurchase(name, refBy); // REGISTRA O CLIENTE!
    alert(`Pedido de ${name} marcado como entregue!`);
  };

  const handleAddManualOrder = async (e) => {
    e.preventDefault();
    if(!manualOrder.productId) return alert("Selecione um produto.");
    const product = products.find(p => p.id === manualOrder.productId);
    
    await addManualOrder({
      customerName: manualOrder.customerName,
      referredBy: manualOrder.referredBy,
      date: manualOrder.date,
      items: [{ ...product, quantity: Number(manualOrder.quantity) }],
      total: product.price * manualOrder.quantity
    });
    setIsModalOpen(false);
    setManualOrder({ customerName: '', date: '', productId: '', quantity: 1, referredBy: '' });
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Store /> Operação & Caixa</h1>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('pdv')} className={`px-4 py-2 font-bold ${activeTab === 'pdv' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><ShoppingCart size={18} className="inline mr-2" /> Caixa Rápido (PDV)</button>
        <button onClick={() => setActiveTab('pending')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'pending' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Clock size={18} /> Pedidos Pendentes {pendingOrders.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingOrders.length}</span>}</button>
      </div>

      {activeTab === 'pdv' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h2 className="text-lg font-bold mb-4 text-gray-800 dark:text-white">Produtos (Clique para add)</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {products.map(p => (
                <button key={p.id} onClick={() => addToPdv(p)} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-brand text-left transition-all">
                  <p className="font-bold text-gray-800 dark:text-white truncate">{p.name}</p>
                  <p className="text-brand-dark font-black text-sm">R$ {p.price.toFixed(2)}</p>
                </button>
              ))}
            </div>
          </div>
          <div>
            <Card className="sticky top-4 border-t-4 border-brand">
              <h2 className="text-lg font-bold mb-4 border-b pb-2 text-gray-800 dark:text-white">Resumo da Venda</h2>
              
              <Input required label="Nome do Cliente (OBRIGATÓRIO)" placeholder="Ex: Maria" value={customerName} onChange={e => setCustomerName(e.target.value)} className="mb-2 border-brand/50" />
              <Input label="Quem Indicou? (Opcional)" placeholder="Ex: Carlos" value={referredBy} onChange={e => setReferredBy(e.target.value)} className="mb-4" />

              <div className="flex flex-col gap-2 min-h-[150px] mb-4">
                {pdvCart.length === 0 ? <p className="text-sm text-gray-400 text-center mt-10">Nenhum item adicionado.</p> : pdvCart.map(item => (
                    <div key={item.id} className="flex justify-between text-sm text-gray-800 dark:text-gray-200">
                      <span>{item.quantity}x {item.name}</span><span className="font-bold">R$ {(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
              </div>
              <div className="flex justify-between items-center text-xl font-black border-t pt-4 mb-4 text-gray-800 dark:text-white">
                <span>Total:</span><span className="text-brand-dark">R$ {pdvTotal.toFixed(2)}</span>
              </div>
              <Button onClick={handleFinishSale} className="w-full h-12" disabled={pdvCart.length === 0}>
                Finalizar e Registrar R$ {pdvTotal.toFixed(2)}
              </Button>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'pending' && (
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-bold text-gray-800 dark:text-white">Fila de Produção / Entregas</h2>
            <Button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-sm py-1"><Plus size={16}/> Encomenda Manual</Button>
          </div>
          {pendingOrders.length === 0 ? (
            <p className="text-center py-10 text-gray-500">Nenhum pedido pendente!</p>
          ) : (
            pendingOrders.map(order => (
              <Card key={order.id} className="flex flex-col md:flex-row justify-between items-center gap-4 border-l-4 border-blue-500 relative">
                <button onClick={() => deleteOrder(order)} className="absolute top-2 right-2 text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                <div className="mt-2 md:mt-0">
                  <h3 className="font-bold text-lg text-gray-800 dark:text-white">{order.customerInfo?.name || order.customerName}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1"><Clock size={14} /> Para o dia: {order.customerInfo?.date || order.date}</p>
                  <p className="text-sm font-bold text-brand-dark mt-1">R$ {order.total.toFixed(2)}</p>
                </div>
                <Button onClick={() => handleCompleteOrder(order)} className="bg-green-500 hover:bg-green-600 shrink-0 w-full md:w-auto mt-4 md:mt-0">
                  <CheckCircle size={18} /> Marcar como Entregue
                </Button>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nova Encomenda Manual">
        <form onSubmit={handleAddManualOrder} className="flex flex-col gap-4">
          <Input required label="Nome do Cliente" value={manualOrder.customerName} onChange={e => setManualOrder({...manualOrder, customerName: e.target.value})} />
          <Input label="Quem Indicou? (Opcional)" value={manualOrder.referredBy} onChange={e => setManualOrder({...manualOrder, referredBy: e.target.value})} />
          <Input required type="date" label="Data de Entrega" value={manualOrder.date} onChange={e => setManualOrder({...manualOrder, date: e.target.value})} />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold">Produto</label>
            <select required className="p-3 border rounded-lg dark:bg-gray-800" value={manualOrder.productId} onChange={e => setManualOrder({...manualOrder, productId: e.target.value})}>
              <option value="">Selecione um cookie...</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} - R$ {p.price}</option>)}
            </select>
          </div>
          <Input required type="number" min="1" label="Quantidade" value={manualOrder.quantity} onChange={e => setManualOrder({...manualOrder, quantity: e.target.value})} />
          <Button type="submit" className="mt-4">Registrar Encomenda</Button>
        </form>
      </Modal>
    </div>
  );
};
