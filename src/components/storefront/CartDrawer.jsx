import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, Info } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useCartStore } from '../../hooks/useCartStore';
import { useStorefront } from '../../hooks/useStorefront';

export const CartDrawer = ({ isOpen, onClose, storePhone }) => {
  const { items, removeItem, getCartTotal, clearCart } = useCartStore();
  const { submitOnlineOrder } = useStorefront();
  
  const [formData, setFormData] = useState({
    name: '', phone: '', referredBy: '', deliveryType: 'retirada', date: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = getCartTotal();

  // Limites de Data (De hoje até 7 dias para frente)
  const today = new Date().toISOString().split('T')[0];
  const maxDateObj = new Date();
  maxDateObj.setDate(maxDateObj.getDate() + 7);
  const maxDate = maxDateObj.toISOString().split('T')[0];

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return alert("Carrinho vazio!");
    setIsSubmitting(true);

    try {
      const orderData = { customerInfo: formData, items, total };
      const orderId = await submitOnlineOrder(orderData);

      let text = `*NOVO PEDIDO (Site)* - #${orderId.slice(0,5)}\n\n`;
      text += `*Cliente:* ${formData.name}\n`;
      text += `*Telefone:* ${formData.phone}\n`;
      if (formData.referredBy) text += `*Indicado por:* ${formData.referredBy}\n`;
      text += `*Tipo:* ${formData.deliveryType.toUpperCase()} para o dia ${formData.date}\n\n`;
      text += `*ITENS:*\n`;
      items.forEach(i => { text += `• ${i.quantity}x ${i.name} - R$ ${(i.price * i.quantity).toFixed(2)}\n`; });
      text += `\n*TOTAL: R$ ${total.toFixed(2)}*`;

      clearCart();
      onClose();
      const encodedText = encodeURIComponent(text);
      window.open(`https://wa.me/55${storePhone}?text=${encodedText}`, '_blank');
      
    } catch (error) {
      alert("Erro ao processar pedido. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-md h-full md:rounded-2xl shadow-2xl flex flex-col">
        
        <div className="p-4 flex justify-between items-center border-b dark:border-gray-800">
          <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingBag /> Carrinho</h2>
          <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full"><X size={20}/></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className="text-center text-gray-500 mt-10">Seu carrinho está vazio 🍪</p>
          ) : (
            items.map(item => (
              <div key={item.id} className="flex justify-between items-center border-b dark:border-gray-800 py-3">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">{item.quantity}x {item.name}</p>
                  <p className="text-sm text-gray-500">R$ {item.price.toFixed(2)}</p>
                </div>
                <button onClick={() => removeItem(item.id)} className="text-red-500 p-2"><Trash2 size={18}/></button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <form onSubmit={handleCheckout} className="p-4 border-t dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Input required label="Seu Nome" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <Input required label="Telefone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              <Input label="Quem te indicou?" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} placeholder="Opcional" />
              <Input required type="date" label="Data" min={today} max={maxDate} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
            </div>
            
            <div className="mb-4 bg-white dark:bg-gray-900 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex gap-4 mb-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="delivery" className="text-brand focus:ring-brand" checked={formData.deliveryType === 'retirada'} onChange={() => setFormData({...formData, deliveryType: 'retirada'})} /> Retirada
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="delivery" className="text-brand focus:ring-brand" checked={formData.deliveryType === 'entrega'} onChange={() => setFormData({...formData, deliveryType: 'entrega'})} /> Entrega
                </label>
              </div>
              
              {/* Mensagens Dinâmicas de Entrega/Retirada */}
              {formData.deliveryType === 'retirada' ? (
                <p className="text-xs text-blue-700 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 p-2 rounded flex items-start gap-1">
                  <Info size={14} className="shrink-0 mt-0.5" /> <strong>Local:</strong> Retirada na UNESP.
                </p>
              ) : (
                <p className="text-xs text-orange-700 bg-orange-50 dark:bg-orange-900/20 dark:text-orange-300 p-2 rounded flex items-start gap-1">
                  <Info size={14} className="shrink-0 mt-0.5" /> 
                  <span>Poderá ser cobrada uma taxa de <strong>ATÉ R$ 2,00</strong>. Atendo entre os bairros Bela Vista e Vila Alemã.</span>
                </p>
              )}
            </div>

            <p className="text-[11px] text-gray-500 text-center italic mb-4">
              ⚠️ A confirmação do pedido será sempre pelo WhatsApp, mediante o meu aval.
            </p>

            <div className="flex justify-between items-center mb-4 text-xl font-black">
              <span className="text-gray-800 dark:text-white">Total:</span>
              <span className="text-brand-dark dark:text-brand-light">R$ {total.toFixed(2)}</span>
            </div>

            <Button type="submit" className="w-full h-12 text-lg" disabled={isSubmitting}>
              {isSubmitting ? 'Processando...' : 'Finalizar Pedido'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
