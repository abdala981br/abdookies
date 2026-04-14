import React, { useState, useEffect } from 'react';
import { X, Trash2, ShoppingBag, Info, CalendarClock, HeartHandshake } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useCartStore } from '../../hooks/useCartStore';
import { useStorefront } from '../../hooks/useStorefront';

export const CartDrawer = ({ isOpen, onClose, storePhone }) => {
  const { items, removeItem, getCartTotal, clearCart } = useCartStore();
  const { submitOnlineOrder } = useStorefront();
  
  const [formData, setFormData] = useState({ name: '', phone: '', referredBy: '', deliveryType: 'retirada', date: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderDetails, setLastOrderDetails] = useState(null);

  const total = getCartTotal();

  // INTELIGÊNCIA DO CALENDÁRIO: Pronta Entrega vs Sob Encomenda
  const [minDate, setMinDate] = useState('');
  const [hasOutOfStock, setHasOutOfStock] = useState(false);
  
  useEffect(() => {
    const todayObj = new Date();
    const todayStr = todayObj.toISOString().split('T')[0];
    
    // A data base começa como HOJE (Para a Pronta Entrega)
    let requiredDate = todayStr;
    let outOfStockFound = false;

    // Vasculha o carrinho item por item
    items.forEach(item => {
      const stock = item.stock || 0;
      
      // SE O ESTOQUE ACABOU (Sob encomenda)
      if (stock <= 0) {
        outOfStockFound = true; // Avisa o sistema que tem item sem estoque
        
        // 1. Se tem fornada marcada pra depois de amanhã, o mínimo é a fornada!
        if (item.nextBatchDate && item.nextBatchDate > requiredDate) {
          requiredDate = item.nextBatchDate;
        } 
        // 2. Se NÃO tem fornada marcada, o mínimo vira AMANHÃ (1 dia de antecedência)
        else if (!item.nextBatchDate || item.nextBatchDate <= todayStr) {
          const tomorrowObj = new Date();
          tomorrowObj.setDate(tomorrowObj.getDate() + 1);
          const tomorrowStr = tomorrowObj.toISOString().split('T')[0];
          
          if (requiredDate < tomorrowStr) {
            requiredDate = tomorrowStr;
          }
        }
      }
    });

    setHasOutOfStock(outOfStockFound);
    setMinDate(requiredDate);
    
    // Se a data já preenchida for menor que a nova data mínima exigida, reseta.
    if (formData.date && formData.date < requiredDate) setFormData({ ...formData, date: '' });
  }, [items, formData.date]);

  const maxDateObj = new Date();
  maxDateObj.setDate(maxDateObj.getDate() + 14);
  const maxDate = maxDateObj.toISOString().split('T')[0];

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (formData.date < minDate) return alert(`A data mínima para estes produtos é dia ${minDate.split('-').reverse().join('/')}.`);
    
    setIsSubmitting(true);
    try {
      const orderData = { customerInfo: formData, items, total };
      const orderId = await submitOnlineOrder(orderData);

      let text = `*NOVO PEDIDO (Site)* - #${orderId.slice(0,5)}\n\n`;
      text += `*Cliente:* ${formData.name}\n`;
      text += `*WhatsApp:* ${formData.phone}\n`;
      if (formData.referredBy) text += `*Indicado por:* ${formData.referredBy}\n`;
      text += `*Tipo:* ${formData.deliveryType.toUpperCase()} para o dia ${formData.date.split('-').reverse().join('/')}\n\n`;
      text += `*ITENS:*\n`;
      items.forEach(i => { text += `• ${i.quantity}x ${i.name} - R$ ${(i.price * i.quantity).toFixed(2)}\n`; });
      text += `\n*TOTAL ESTIMADO: R$ ${total.toFixed(2)}*`;

      setLastOrderDetails({ id: orderId.slice(0,5), name: formData.name, total });
      clearCart();
      setOrderSuccess(true);
      window.open(`https://wa.me/55${storePhone}?text=${encodeURIComponent(text)}`, '_blank');
    } catch (error) { alert("Erro ao processar."); } 
    finally { setIsSubmitting(false); }
  };

  const handleCloseAndReset = () => {
    setOrderSuccess(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-md h-full md:rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">
        
        {/* TELA DE SUCESSO (Cobre o carrinho quando finaliza) */}
        {orderSuccess ? (
          <div className="absolute inset-0 z-10 bg-white dark:bg-gray-900 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center mb-6">
              <HeartHandshake size={40} />
            </div>
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">Pedido Recebido, {lastOrderDetails?.name}!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8">Sua fornada está garantida na nossa lista de produção.</p>
            
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl w-full mb-8 border border-gray-100 dark:border-gray-700">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-1">Resumo da Solicitação</p>
              <div className="flex justify-between text-sm text-gray-500 mb-1"><span>Pedido:</span><span className="font-bold">#{lastOrderDetails?.id}</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>Valor Estimado:</span><span className="font-bold text-brand-dark">R$ {lastOrderDetails?.total.toFixed(2)}</span></div>
            </div>

            <p className="text-xs text-gray-400 italic mb-8 px-2">
              Se o seu WhatsApp não abriu ou fechou sem querer, não se preocupe! Nós recebemos o seu pedido pelo sistema e entraremos em contato no número que você cadastrou para confirmar.
            </p>

            <Button onClick={handleCloseAndReset} className="w-full h-14 text-lg">Voltar para a Loja</Button>
          </div>
        ) : (
          
          /* TELA NORMAL DO CARRINHO (FORMS LIMPOS) */
          <>
            <div className="p-4 flex justify-between items-center border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800 dark:text-white"><ShoppingBag /> Seu Carrinho</h2>
              <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-200"><X size={20}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-gray-900">
              {items.length === 0 ? <p className="text-center text-gray-500 mt-10 font-medium">Sua sacola está vazia.</p> : items.map(item => (
                <div key={item.id} className="flex justify-between items-center border-b border-gray-100 dark:border-gray-800 py-4">
                  <div>
                    <p className="font-bold text-gray-800 dark:text-white">{item.quantity}x {item.name}</p>
                    <p className="text-sm text-brand-dark font-black">R$ {item.price.toFixed(2)}</p>
                    
                    {/* AVISOS INTELIGENTES DE ESTOQUE NO CARRINHO */}
                    {(item.stock || 0) > 0 ? (
                      <p className="text-[10px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded mt-1 inline-flex items-center font-bold">
                        ✅ Pronta Entrega
                      </p>
                    ) : item.nextBatchDate && item.nextBatchDate > new Date().toISOString().split('T')[0] ? (
                      <p className="text-[10px] bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-2 py-0.5 rounded mt-1 inline-flex items-center gap-1 font-bold">
                        <CalendarClock size={10}/> Disponível dia: {item.nextBatchDate.split('-').reverse().join('/')}
                      </p>
                    ) : (
                      <p className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded mt-1 inline-flex items-center gap-1 font-bold">
                        <CalendarClock size={10}/> Sob Encomenda
                      </p>
                    )}
                  </div>
                  <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={18}/></button>
                </div>
              ))}
            </div>

            {items.length > 0 && (
              <form onSubmit={handleCheckout} className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <Input required label="Seu Nome" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-transparent" />
                  <Input required label="WhatsApp" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="bg-transparent" />
                  <Input label="Quem te indicou?" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} placeholder="Nome da pessoa" className="bg-transparent" />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Data Desejada</label>
                    <input required type="date" min={minDate} max={maxDate} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-brand" />
                    {hasOutOfStock && <span className="text-[9px] text-orange-500 font-bold mt-1">Sua sacola tem itens sob encomenda.</span>}
                  </div>
                </div>
                
                <div className="mb-4 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="flex gap-4 mb-3">
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700 dark:text-gray-300"><input type="radio" name="delivery" className="text-brand w-4 h-4" checked={formData.deliveryType === 'retirada'} onChange={() => setFormData({...formData, deliveryType: 'retirada'})} /> Retirar</label>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700 dark:text-gray-300"><input type="radio" name="delivery" className="text-brand w-4 h-4" checked={formData.deliveryType === 'entrega'} onChange={() => setFormData({...formData, deliveryType: 'entrega'})} /> Receber</label>
                  </div>
                  
                  {formData.deliveryType === 'retirada' ? (
                    <p className="text-xs text-blue-700 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 p-2 rounded flex items-start gap-1"><Info size={14} className="shrink-0 mt-0.5" /> <strong>Local:</strong> Retirada na UNESP.</p>
                  ) : (
                    <p className="text-xs text-orange-700 bg-orange-50 dark:bg-orange-900/20 dark:text-orange-300 p-2 rounded flex items-start gap-1"><Info size={14} className="shrink-0 mt-0.5" /> <span>Poderá ser cobrada uma taxa de <strong>ATÉ R$ 2,00</strong>. Atendo entre os bairros Bela Vista e Vila Alemã.</span></p>
                  )}
                </div>

                <p className="text-xs text-gray-500 text-center italic mb-4 px-2">
                  ⚠️ Lembre-se: O pedido só é válido após a nossa confirmação e bate-papo no WhatsApp. Vamos acertar os detalhes por lá! 🍪
                </p>

                <div className="flex justify-between items-center mb-4 text-xl font-black text-gray-800 dark:text-white">
                  <span>Total Estimado:</span><span className="text-brand-dark">R$ {total.toFixed(2)}</span>
                </div>

                <Button type="submit" className="w-full h-14 text-lg shadow-lg" disabled={isSubmitting}>
                  {isSubmitting ? 'Preparando pedido...' : 'Finalizar Pedido'}
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
