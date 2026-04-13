import React, { useEffect, useState } from 'react';
import { Store, ShoppingCart, Clock, CheckCircle, Package } from 'lucide-react';
import { useOperations } from '../../hooks/useOperations';
import { useCatalog } from '../../hooks/useCatalog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export const Operations = () => {
  const { pendingOrders, fetchPendingOrders, registerSale, completeOrder } = useOperations();
  const { products, fetchProducts } = useCatalog();
  
  const [activeTab, setActiveTab] = useState('pdv');
  const [pdvCart, setPdvCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  
  useEffect(() => {
    fetchPendingOrders();
    fetchProducts();
  }, [fetchPendingOrders, fetchProducts]);

  // PDV Logic
  const addToPdv = (product) => {
    const existing = pdvCart.find(i => i.id === product.id);
    if (existing) {
      setPdvCart(pdvCart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setPdvCart([...pdvCart, { ...product, quantity: 1 }]);
    }
  };

  const pdvTotal = pdvCart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleFinishSale = async () => {
    if (pdvCart.length === 0) return alert("Adicione itens à venda.");
    const success = await registerSale({
      customerName: customerName || 'Venda Balcão',
      items: pdvCart,
      total: pdvTotal,
      type: 'pos' // Point of Sale (Caixa)
    });
    
    if (success) {
      setPdvCart([]);
      setCustomerName('');
      alert("Venda registrada com sucesso!");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <Store /> Operação & Caixa
        </h1>
        <p className="text-sm text-gray-500">Registre vendas rápidas e gerencie entregas pendentes.</p>
      </div>

      {/* TABS */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('pdv')} className={`px-4 py-2 font-bold ${activeTab === 'pdv' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}>
          <ShoppingCart size={18} className="inline mr-2" /> Venda Rápida (PDV)
        </button>
          <button onClick={() => setActiveTab('pending')} className={`px-4 py-2 font-bold flex items-center gap-2 ${activeTab === 'pending' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>          <Clock size={18} /> Pedidos Pendentes
          {pendingOrders.length > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingOrders.length}</span>
          )}
        </button>
      </div>

      {/* CONTEÚDO: PDV */}
      {activeTab === 'pdv' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lado Esquerdo: Catálogo para clicar */}
          <div className="lg:col-span-2">
            <h2 className="text-lg font-bold mb-4">Produtos Disponíveis</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {products.map(p => (
                <button key={p.id} onClick={() => addToPdv(p)} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-brand text-left transition-all">
                  <p className="font-bold text-gray-800 dark:text-white truncate">{p.name}</p>
                  <p className="text-brand-dark font-black text-sm">R$ {p.price.toFixed(2)}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Lado Direito: O Cupom Fiscal / Carrinho */}
          <div>
            <Card className="sticky top-4">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">Resumo da Venda</h2>
              
              <Input label="Nome do Cliente (Opcional)" placeholder="Ex: Maria" value={customerName} onChange={e => setCustomerName(e.target.value)} className="mb-4" />

              <div className="flex flex-col gap-2 min-h-[150px] mb-4">
                {pdvCart.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center mt-10">Nenhum item adicionado.</p>
                ) : (
                  pdvCart.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.quantity}x {item.name}</span>
                      <span className="font-bold">R$ {(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-between items-center text-xl font-black border-t pt-4 mb-4">
                <span>Total:</span>
                <span className="text-brand-dark">R$ {pdvTotal.toFixed(2)}</span>
              </div>

              <Button onClick={handleFinishSale} className="w-full h-12" disabled={pdvCart.length === 0}>
                Finalizar e Registrar R$ {pdvTotal.toFixed(2)}
              </Button>
            </Card>
          </div>
        </div>
      )}

      {/* CONTEÚDO: PENDENTES */}
      {activeTab === 'pending' && (
        <div className="flex flex-col gap-4">
          {pendingOrders.length === 0 ? (
            <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-xl">
              <CheckCircle size={48} className="mx-auto text-green-500 mb-4" />
              <p className="text-gray-500 font-bold">Nenhum pedido pendente! Tudo entregue.</p>
            </div>
          ) : (
            pendingOrders.map(order => (
              <Card key={order.id} className="flex flex-col md:flex-row justify-between items-center gap-4 border-l-4 border-blue-500">
                <div>
                  <h3 className="font-bold text-lg">{order.customerName}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1"><Clock size={14} /> Para o dia: {order.date}</p>
                  <p className="text-sm font-bold text-brand-dark mt-1">R$ {order.total.toFixed(2)}</p>
                </div>
                <Button onClick={() => completeOrder(order)} className="bg-green-500 hover:bg-green-600 shrink-0">
                  <CheckCircle size={18} /> Marcar como Entregue
                </Button>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};
