import React, { useState, useEffect } from 'react';
import { X, Trash2, ShoppingBag, Info, CalendarClock, HeartHandshake, Minus, Plus, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useCartStore } from '../../hooks/useCartStore';
import { useStorefront } from '../../hooks/useStorefront';

const MIN_DAYS_AHEAD = 1;

export const CartDrawer = ({ isOpen, onClose, storePhone }) => {
  const { items, addItem, removeItem, getCartTotal, clearCart } = useCartStore();
  const { submitOnlineOrder } = useStorefront();
  
  const [formData, setFormData] = useState({ name: '', phone: '', referredBy: '', deliveryType: 'retirada', date: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderDetails, setLastOrderDetails] = useState(null);

  const total = getCartTotal();

  const [minDate, setMinDate] = useState('');
  const [maxDate, setMaxDate] = useState('');
  const [hasOutOfStock, setHasOutOfStock] = useState(false);
  
  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    let requiredMinDate = todayStr; 
    let requiredMaxDateObj = new Date();
    requiredMaxDateObj.setDate(requiredMaxDateObj.getDate() + 5); 
    let outOfStockFound = false;

    items.forEach(item => {
      // REGRA MESTRA: Se o cliente pediu MAIS do que o que tem disponível (ou se já não tinha disponível)
      const requestedQty = item.quantity;
      const availableQty = item.availableStock || 0; // Quantidade que o card calculou que sobrou
      
      const isExceedingStock = requestedQty > availableQty;

      if (!item.isReadyToGo || isExceedingStock) {
        outOfStockFound = true;
        
        // Pula pra 7 dias ou pra data da próxima fornada
        let targetDateStr = '';
        if (item.nextBatchDate && item.nextBatchDate > todayStr) {
          targetDateStr = item.nextBatchDate;
        } else {
          const minAheadObj = new Date();
          minAheadObj.setDate(minAheadObj.getDate() + MIN_DAYS_AHEAD); // Vai pra amanhã (Sob encomenda padrão)
          targetDateStr = minAheadObj.toISOString().split('T')[0];
        }
        
        if (requiredMinDate < targetDateStr) requiredMinDate = targetDateStr;
        
        requiredMaxDateObj = new Date();
        requiredMaxDateObj.setDate(requiredMaxDateObj.getDate() + 14);
      }
    });

    setHasOutOfStock(outOfStockFound);
    setMinDate(requiredMinDate);
    setMaxDate(requiredMaxDateObj.toISOString().split('T')[0]);
    
    if (formData.date && (formData.date < requiredMinDate || formData.date > requiredMaxDateObj.toISOString().split('T')[0])) {
      setFormData({ ...formData, date: '' });
    }
  }, [items, formData.date]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (formData.date < minDate || formData.date > maxDate) return alert(`A janela permitida é de ${minDate.split('-').reverse().join('/')} a ${maxDate.split('-').reverse().join('/')}.`);
    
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
      items.forEach(i => { text += `• ${i.quantity}x ${i.name} ${i.quantity > (i.availableStock || 0) ? '(ENCOMENDA)' : '(PRONTA ENTREGA)'} - R$ ${(i.price * i.quantity).toFixed(2)}\n`; });
      text += `\n*TOTAL ESTIMADO: R$ ${total.toFixed(2)}*`;

      setLastOrderDetails({ id: orderId.slice(0,5), name: formData.name, total });
      clearCart();
      setOrderSuccess(true);
      window.open(`https://wa.me/55${storePhone}?text=${encodeURIComponent(text)}`, '_blank');
    } catch (error) { alert("Erro ao processar o pedido."); } 
    finally { setIsSubmitting(false); }
  };

  const handleCloseAndReset = () => { setOrderSuccess(false); onClose(); };

  const decreaseQuantity = (item) => {
    if (item.quantity > 1) addItem(item, -1);
    else removeItem(item.id);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-md h-full md:rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">
        
        {orderSuccess ? (
          <div className="absolute inset-0 z-10 bg-white dark:bg-gray-900 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center mb-6"><HeartHandshake size={40} /></div>
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">Pedido Recebido, {lastOrderDetails?.name}!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8">Sua fornada está garantida na nossa lista de produção.</p>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl w-full mb-8 border border-gray-100 dark:border-gray-700">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-1">Resumo da Solicitação</p>
              <div className="flex justify-between text-sm text-gray-500 mb-1"><span>Pedido:</span><span className="font-bold">#{lastOrderDetails?.id}</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>Valor Estimado:</span><span className="font-bold text-brand-dark">R$ {lastOrderDetails?.total.toFixed(2)}</span></div>
            </div>
            <p className="text-xs text-gray-400 italic mb-8 px-2">Se o seu WhatsApp não abriu ou fechou sem querer, não se preocupe! Nós recebemos o seu pedido pelo sistema e entraremos em contato no número que você cadastrou para confirmar.</p>
            <Button onClick={handleCloseAndReset} className="w-full h-14 text-lg">Voltar para a Loja</Button>
          </div>
        ) : (
          
          <>
            <div className="p-4 flex justify-between items-center border-b border-gray-100 dark:border-gray-800 shrink-0">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800 dark:text-white"><ShoppingBag /> Seu Carrinho</h2>
              <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-200"><X size={20}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-gray-900">
              {items.length === 0 ? <p className="text-center text-gray-500 mt-10 font-medium">Sua sacola está vazia.</p> : items.map(item => {
                
                const isExceedingStock = item.quantity > (item.availableStock || 0);

                return (
                <div key={item.id} className="flex flex-col border-b border-gray-100 dark:border-gray-800 py-4 gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-gray-800 dark:text-white text-lg">{item.quantity}x {item.name}</p>
                      <p className="text-sm text-brand-dark font-black">R$ {item.price.toFixed(2)}</p>
                      
                      {item.isReadyToGo && !isExceedingStock ? (
                        <p className="text-[10px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded mt-1 inline-flex items-center font-bold">✅ Pronta Entrega</p>
                      ) : (
                        <p className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded mt-1 inline-flex items-center gap-1 font-bold">
                          <CalendarClock size={10}/> Sob Encomenda {isExceedingStock ? '(Excedeu Estoque Hoje)' : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 p-2 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <button onClick={() => decreaseQuantity(item)} className="p-1.5 bg-white dark:bg-gray-700 rounded-md text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-600 hover:text-brand"><Minus size={14}/></button>
                      <span className="font-black text-gray-800 dark:text-white min-w-[20px] text-center">{item.quantity}</span>
                      <button onClick={() => addItem(item, 1)} className="p-1.5 bg-white dark:bg-gray-700 rounded-md text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-600 hover:text-brand"><Plus size={14}/></button>
                    </div>
                    <span className="font-black text-gray-800 dark:text-white">R$ {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                </div>
              )})}
            </div>

            {items.length > 0 && (
              <form onSubmit={handleCheckout} className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <Input required label="Seu Nome" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-transparent" />
                  <Input required label="WhatsApp" type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="bg-transparent" />
                  <Input label="Quem indicou?" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} placeholder="Nome (Opcional)" className="bg-transparent" />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Data Desejada</label>
                    <input required type="date" min={minDate} max={maxDate} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-brand" />
                    {hasOutOfStock && <span className="text-[9px] text-orange-500 font-bold mt-1 leading-tight flex items-center gap-1"><AlertTriangle size={10}/> Quantidade excedeu o estoque diário!</span>}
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

                <p className="text-xs text-gray-500 text-center italic mb-4 px-2">⚠️ Lembre-se: O pedido só é válido após a nossa confirmação e bate-papo no WhatsApp. Vamos acertar os detalhes por lá! 🍪</p>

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
