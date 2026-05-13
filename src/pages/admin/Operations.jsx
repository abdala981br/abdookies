import React, { useEffect, useState } from 'react';
import { Store, ShoppingCart, Clock, CheckCircle, Package, Plus, Trash2, Search, FileText, Tag, Edit, AlertTriangle, Phone, Pin } from 'lucide-react';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog';
import { useCustomers } from '../../hooks/useCustomers';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';

// FUNÇÃO PARA FORMATAR A DATA NO PADRÃO BRASILEIRO
const formatDateBR = (dateString) => {
  if (!dateString) return '';
  if (dateString.includes('/')) return dateString;
  const parts = dateString.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateString;
};

export const Operations = () => {
  const { pendingOrders, fetchPendingOrders, registerSale, completeOrder, addManualOrder, deleteOrder, updateOrder, togglePinOrder } = useOperations();
  const { products, fetchProducts } = useCatalog();
  const { customers, trackCustomerPurchase, fetchCustomers } = useCustomers();
  
  const [activeTab, setActiveTab] = useState('pdv');
  const [pdvCart, setPdvCart] = useState([]);
  
  const [customerName, setCustomerName] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [pdvNotes, setPdvNotes] = useState('');
  const [discountType, setDiscountType] = useState('none');
  const [discountValue, setDiscountValue] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [manualOrder, setManualOrder] = useState({ customerName: '', date: '', productId: '', quantity: 1, referredBy: '' });
  
  // O NOVO FILTRO DE PESQUISA INTELIGENTE
  const [searchFilter, setSearchFilter] = useState('');

  const [isEditOrderModalOpen, setIsEditOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  
  useEffect(() => { fetchPendingOrders(); fetchProducts(); fetchCustomers(); }, [fetchPendingOrders, fetchProducts, fetchCustomers]);

  const addToPdv = (product) => {
    const existing = pdvCart.find(i => i.id === product.id);
    if (existing) setPdvCart(pdvCart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    else setPdvCart([...pdvCart, { ...product, quantity: 1 }]);
  };
  const removeFromPdv = (id) => setPdvCart(pdvCart.filter(i => i.id !== id));

  const pdvSubtotal = pdvCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  let pdvTotal = pdvSubtotal;
  let discountApplied = 0;

  if (discountType === 'percent' && discountValue) {
    discountApplied = pdvSubtotal * (Number(discountValue) / 100);
    pdvTotal = pdvSubtotal - discountApplied;
  } else if (discountType === 'money' && discountValue) {
    discountApplied = Number(String(discountValue).replace(',','.'));
    pdvTotal = pdvSubtotal - discountApplied;
  }
  if (pdvTotal < 0) pdvTotal = 0;

  const handleFinishSale = async () => {
    if (pdvCart.length === 0) return alert("Adicione itens à venda.");
    if (!customerName.trim()) return alert("O Nome do Cliente é OBRIGATÓRIO!");

    const finalNotes = pdvNotes + (discountApplied > 0 ? ` [Desc. de R$ ${discountApplied.toFixed(2)}]` : '');
    const todayStr = new Date().toISOString().split('T')[0];

    const success = await registerSale({ 
      customerName, referredBy, items: pdvCart, total: pdvTotal, subtotal: pdvSubtotal, discount: discountApplied, notes: finalNotes, type: 'pos', date: todayStr 
    });
    
    if (success) { 
      await trackCustomerPurchase(customerName, referredBy, { items: pdvCart, total: pdvTotal, date: todayStr });
      setPdvCart([]); setCustomerName(''); setReferredBy(''); setPdvNotes(''); setDiscountType('none'); setDiscountValue('');
      alert("Venda registrada e CRM atualizado!"); 
    }
  };

  const handleCompleteOrder = async (order) => {
    const name = order.customerInfo?.name || order.customerName;
    const refBy = order.customerInfo?.referredBy || order.referredBy || '';
    const date = order.customerInfo?.date || order.date;
    
    await completeOrder(order);
    await trackCustomerPurchase(name, refBy, { items: order.items, total: order.total, date });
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

  const handleEditOrderSubmit = async (e) => {
    e.preventDefault();
    await updateOrder(editingOrder);
    setIsEditOrderModalOpen(false);
  };

  const getReservedCount = (productName) => {
    let count = 0;
    pendingOrders.forEach(order => { if(order.items) order.items.forEach(item => { if (item.name === productName) count += item.quantity; }); });
    return count;
  };

  // A LÓGICA DE URGÊNCIA (AutoPin) QUE FALTAVA!
  const todayStr = new Date().toISOString().split('T')[0];
  const isAutoPinned = (orderDate) => {
    if (!orderDate) return false;
    const oDate = new Date(orderDate);
    const tDate = new Date(todayStr);
    const diffDays = Math.ceil((oDate - tDate) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 2; 
  };

  let sortedOrders = [...pendingOrders].sort((a, b) => {
    const dateA = a.customerInfo?.date || a.date || '9999-12-31';
    const dateB = b.customerInfo?.date || b.date || '9999-12-31';
    const pinA = a.isPinned || isAutoPinned(dateA);
    const pinB = b.isPinned || isAutoPinned(dateB);
    if (pinA && !pinB) return -1;
    if (!pinA && pinB) return 1;
    return dateA.localeCompare(dateB);
  });

  // A LÓGICA DO FILTRO MULTI-USO (Nome, ID ou Data)
  const filteredOrders = sortedOrders.filter(order => {
    if (!searchFilter) return true; 
    
    const searchLower = searchFilter.toLowerCase();
    const orderDate = order.customerInfo?.date || order.date || '';
    const orderName = (order.customerInfo?.name || order.customerName || '').toLowerCase();
    const orderId = order.id.slice(0,5).toLowerCase(); 

    return orderDate.includes(searchFilter) || orderName.includes(searchLower) || orderId.includes(searchLower);
  });

  const kitchenSummary = {};
  filteredOrders.forEach(order => {
    if (order.items) order.items.forEach(item => { if(!kitchenSummary[item.name]) kitchenSummary[item.name] = 0; kitchenSummary[item.name] += item.quantity; });
  });

  return (
    <div className="flex flex-col gap-6">
      <datalist id="customerNamesList">
        {customers.map(c => <option key={c.id} value={c.name} />)}
      </datalist>

      <div><h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Store /> Operação & PDV</h1></div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('pdv')} className={`px-4 py-2 font-bold ${activeTab === 'pdv' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><ShoppingCart size={18} className="inline mr-2" /> PDV (Venda)</button>
        <button onClick={() => setActiveTab('pending')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'pending' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Clock size={18} /> Pedidos Pendentes {pendingOrders.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingOrders.length}</span>}</button>
      </div>

      {activeTab === 'pdv' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Produtos (Livre P/ Venda)</h2>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {products.map(p => {
                  const available = Math.max(0, (p.stock || 0) - getReservedCount(p.name));
                  return (
                  <button key={p.id} onClick={() => addToPdv(p)} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-brand text-left transition-all relative overflow-hidden">
                    <p className="font-bold text-gray-800 dark:text-white truncate">{p.name}</p>
                    <p className="text-brand-dark font-black text-sm">R$ {p.price.toFixed(2)}</p>
                    <div className={`absolute top-0 right-0 px-2 py-0.5 text-[10px] font-bold rounded-bl-lg ${available > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>Livre: {available}</div>
                  </button>
                )})}
              </div>
            </Card>

            <Card className="flex flex-col gap-4">
              <h2 className="text-lg font-bold border-b border-gray-100 dark:border-gray-700 pb-2 text-gray-800 dark:text-white">Fechamento e Cliente</h2>
              <Input required label="Nome do Cliente (OBRIGATÓRIO)" placeholder="Ex: Maria" list="customerNamesList" value={customerName} onChange={e => setCustomerName(e.target.value)} className="border-brand/50" />
              <Input label="Quem Indicou? (Opcional)" placeholder="Ex: Carlos" list="customerNamesList" value={referredBy} onChange={e => setReferredBy(e.target.value)} />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1"><FileText size={16}/> Observações</label>
                <textarea rows={2} className="p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 outline-none focus:ring-2 focus:ring-brand" placeholder="Ex: Pagou no PIX, não quer laço na caixa..." value={pdvNotes} onChange={e => setPdvNotes(e.target.value)} />
              </div>
            </Card>
          </div>

          <div>
            <Card className="sticky top-4">
              <h2 className="text-lg font-bold mb-4 border-b border-gray-100 dark:border-gray-700 pb-2 text-gray-800 dark:text-white">Carrinho da Venda</h2>
              <div className="flex flex-col gap-2 min-h-[120px] bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                {pdvCart.length === 0 ? <p className="text-center text-gray-400 mt-6">O carrinho está vazio.</p> : pdvCart.map(item => (
                  <div key={item.id} className="flex justify-between items-center bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="flex flex-col"><span className="font-bold text-gray-800 dark:text-white">{item.quantity}x {item.name}</span><span className="text-xs text-brand-dark font-black">R$ {(item.price * item.quantity).toFixed(2)}</span></div>
                    <button onClick={() => removeFromPdv(item.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                  </div>
                ))}
              </div>

              <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-xl border border-orange-200 dark:border-orange-800/50 mt-4 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Tag size={16} className="text-orange-600 dark:text-orange-400" />
                  <span className="text-sm font-bold text-orange-900 dark:text-orange-100">Aplicar Desconto</span>
                  <select className="p-1 rounded text-sm bg-white dark:bg-gray-800 outline-none" value={discountType} onChange={e => {setDiscountType(e.target.value); setDiscountValue('');}}>
                    <option value="none">Nenhum</option>
                    <option value="percent">Porcentagem (%)</option>
                    <option value="money">Valor Fixo (R$)</option>
                  </select>
                </div>
                {discountType !== 'none' && (
                  <div className="flex items-center gap-2">
                    <Input type="number" placeholder={discountType === 'percent' ? "Ex: 10" : "Ex: 5,00"} value={discountValue} onChange={e => setDiscountValue(e.target.value)} className="w-1/2" />
                    <span className="text-sm font-bold text-red-500">- R$ {discountApplied.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col mt-4">
                {discountApplied > 0 && <div className="flex justify-between text-sm text-gray-500 line-through mb-1"><span>Subtotal:</span><span>R$ {pdvSubtotal.toFixed(2)}</span></div>}
                <div className="flex justify-between items-center text-2xl font-black text-gray-800 dark:text-white">
                  <span>Total a Pagar:</span><span className="text-brand-dark">R$ {pdvTotal.toFixed(2)}</span>
                </div>
              </div>
              <Button onClick={handleFinishSale} className="w-full h-14 text-lg mt-4 shadow-xl" disabled={pdvCart.length === 0}>
                Finalizar Venda (R$ {pdvTotal.toFixed(2)})
              </Button>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'pending' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 flex flex-col gap-4">
            
            {/* A BARRA DE PESQUISA SUPER INTELIGENTE */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-2">
              <div className="flex items-center gap-2 w-full md:w-auto relative">
                <Search size={20} className="text-gray-400 absolute left-3" />
                <input 
                  type="text" 
                  placeholder="Pesquisar pedido, nome ou data..." 
                  value={searchFilter} 
                  onChange={e => setSearchFilter(e.target.value)} 
                  className="pl-10 p-2 w-full md:w-72 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" 
                />
                {searchFilter && <button onClick={() => setSearchFilter('')} className="text-xs text-red-500 font-bold ml-2">Limpar</button>}
              </div>
              <Button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto"><Plus size={16}/> Encomenda Manual</Button>
            </div>
            
            {filteredOrders.length === 0 ? <p className="text-center py-10 text-gray-500">Nenhum pedido encontrado!</p> : filteredOrders.map(order => {
              
              const needsBefore = order.customerInfo?.needsBefore || order.customerInfo?.notes?.includes('[🚨 PRECISA ANTES DO PRAZO]');
              const name = order.customerInfo?.name || order.customerName;
              const refBy = order.customerInfo?.referredBy || order.referredBy || '';
              const phone = order.customerInfo?.phone || '';
              const notes = order.customerInfo?.notes || order.notes || '';
              
              const rawDate = order.customerInfo?.date || order.date;
              const formattedDate = formatDateBR(rawDate);
              
              const isPinned = order.isPinned || isAutoPinned(rawDate);

              return (
              <Card key={order.id} className={`flex flex-col md:flex-row justify-between gap-4 border-l-4 ${order.source === 'online' ? 'border-brand' : 'border-blue-500'} relative ${isPinned ? 'ring-2 ring-yellow-400 bg-yellow-50/30 dark:bg-yellow-900/10' : ''}`}>
                
                <div className="absolute top-2 right-2 flex items-center gap-2">
                  <button onClick={() => togglePinOrder(order)} className={`p-1 ${isPinned ? 'text-yellow-500' : 'text-gray-300 hover:text-yellow-500'}`} title="Destacar"><Pin size={16} fill={isPinned ? 'currentColor' : 'none'}/></button>
                  <button onClick={() => {
                    const editedOrder = { ...order, editName: name, editRefBy: refBy };
                    setEditingOrder(editedOrder);
                    setIsEditOrderModalOpen(true);
                  }} className="text-blue-400 hover:text-blue-600 p-1"><Edit size={16}/></button>
                  <button onClick={() => deleteOrder(order)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                </div>

                <div className="flex-1 mt-2 md:mt-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-xl text-gray-800 dark:text-white">{name}</h3>
                    {needsBefore && <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 animate-pulse"><AlertTriangle size={10}/> URGENTE</span>}
                  </div>
                  
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-sm text-gray-600 dark:text-gray-400">
                    <p className={`flex items-center gap-1 font-bold ${isPinned ? 'text-red-500' : 'text-gray-800 dark:text-gray-300'}`}><Clock size={14} /> Para: {formattedDate}</p>
                    {/* O ID DO PEDIDO APARECE AQUI! */}
                    <p className="bg-gray-200 dark:bg-gray-800 px-2 py-0.5 rounded font-mono text-[10px]">#{order.id.slice(0,5)}</p>
                    
                    {phone && <a href={`https://wa.me/55${phone}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-green-600 dark:text-green-500 hover:underline"><Phone size={14}/> {phone}</a>}
                    {refBy && <p className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 w-max px-2 py-0.5 rounded mt-1">Indicação: {refBy}</p>}
                    <p className="text-xs font-bold uppercase tracking-wider mt-1">{order.source === 'online' ? '🌐 Site' : '📝 Manual'}</p>
                  </div>
                  
                  <div className="mt-2 pl-3 border-l-2 border-gray-200 dark:border-gray-700">
                    {order.items?.map((item, i) => <p key={i} className="text-sm font-bold text-gray-800 dark:text-gray-200">• {item.quantity}x {item.name}</p>)}
                  </div>

                  {notes && (
                    <div className="mt-3 bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded text-sm text-yellow-800 dark:text-yellow-400 italic flex gap-2">
                      <FileText size={16} className="shrink-0 mt-0.5" /> "{notes.replace('[🚨 PRECISA ANTES DO PRAZO] ', '')}"
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 w-full md:w-auto border-t md:border-t-0 md:border-l border-gray-100 dark:border-gray-800 pt-4 md:pt-0 md:pl-4">
                  <p className="text-sm text-gray-500">Total a Pagar</p>
                  <p className="text-2xl font-black text-brand-dark mb-2">R$ {order.total.toFixed(2)}</p>
                  <Button onClick={() => handleCompleteOrder(order)} className="bg-green-500 hover:bg-green-600 shrink-0 w-full text-sm py-2 h-12 shadow-md">
                    <CheckCircle size={18} className="mr-2"/> Entregue
                  </Button>
                </div>
              </Card>
            )})}
          </div>

          <div>
            <Card className="sticky top-4 bg-brand-light/20 border-brand/30 dark:bg-brand-dark/10">
              <h2 className="text-lg font-black text-yellow-950 dark:text-brand-light border-b border-brand/20 pb-2 mb-4 flex items-center gap-2"><Package size={20}/> Resumo da Cozinha</h2>
              <div className="flex flex-col gap-2">
                {Object.keys(kitchenSummary).length === 0 ? <p className="text-sm text-gray-500 font-bold">Nada a produzir!</p> : 
                  Object.keys(kitchenSummary).map(prodName => (
                    <div key={prodName} className="flex justify-between items-center bg-white/50 dark:bg-black/20 p-2 rounded border border-brand/10">
                      <span className="text-sm font-bold text-yellow-950 dark:text-gray-200">{prodName}</span><span className="font-black text-brand-dark dark:text-brand text-lg">{kitchenSummary[prodName]} un.</span>
                    </div>
                  ))
                }
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE PEDIDOS */}
      <Modal isOpen={isEditOrderModalOpen} onClose={() => setIsEditOrderModalOpen(false)} title="Corrigir Dados do Cliente">
        <form onSubmit={handleEditOrderSubmit} className="flex flex-col gap-4">
          <Input required label="Nome do Cliente (Correto)" list="customerNamesList" value={editingOrder?.editName || ''} onChange={e => setEditingOrder({...editingOrder, editName: e.target.value})} />
          <Input label="Quem Indicou? (Completar automático)" list="customerNamesList" value={editingOrder?.editRefBy || ''} onChange={e => setEditingOrder({...editingOrder, editRefBy: e.target.value})} />
          <p className="text-xs text-gray-500 italic">Dica: Ao digitar as primeiras letras, clique no nome que aparecer na lista para vincular corretamente o brinde!</p>
          <Button type="submit" className="mt-4">Salvar Correção</Button>
        </form>
      </Modal>

      {/* MODAL ENCOMENDA MANUAL */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nova Encomenda Manual">
        <form onSubmit={handleAddManualOrder} className="flex flex-col gap-4">
          <Input required label="Nome do Cliente" list="customerNamesList" value={manualOrder.customerName} onChange={e => setManualOrder({...manualOrder, customerName: e.target.value})} />
          <Input label="Quem Indicou? (Opcional)" list="customerNamesList" value={manualOrder.referredBy} onChange={e => setManualOrder({...manualOrder, referredBy: e.target.value})} />
          <Input required type="date" label="Data de Entrega" value={manualOrder.date} onChange={e => setManualOrder({...manualOrder, date: e.target.value})} />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Produto</label>
            <select required className="p-3 border rounded-lg dark:bg-gray-800 text-gray-900 dark:text-white outline-none" value={manualOrder.productId} onChange={e => setManualOrder({...manualOrder, productId: e.target.value})}>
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
