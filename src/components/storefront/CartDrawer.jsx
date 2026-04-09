import React, { useState } from 'react';
import { X, Trash2, ShoppingBag } from 'lucide-react';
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

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return alert("Carrinho vazio!");
    setIsSubmitting(true);

    try {
      // 1. Salvar no Firebase
      const orderData = { customerInfo: formData, items, total };
      const orderId = await submitOnlineOrder(orderData);

      // 2. Montar mensagem do WhatsApp
      let text = `*NOVO PEDIDO (Site)* - #${orderId.slice(0,5)}\n\n`;
      text += `*Cliente:* ${formData.name}\n`;
      text += `*Telefone:* ${formData.phone}\n`;
      if (formData.referredBy) text += `*Indicado por:* ${formData.referredBy}\n`;
      text += `*Tipo:* ${formData.deliveryType.toUpperCase()} para o dia ${formData.date}\n\n`;
      text += `*ITENS:*\n`;
      items.forEach(i => { text += `• ${i.quantity}x ${i.name} - R$ ${(i.price * i.quantity).toFixed(2)}\n`; });
      text += `\n*TOTAL: R$ ${total.toFixed(2)}*`;

      // 3. Limpar carrinho e Redirecionar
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 w-full max-w-md h-full shadow-2xl flex flex-col animate-slide-in-right">
        
        {/* Header do Carrinho */}
        <div className="p-4 flex justify-between items-center border-b dark:border-gray-800">
          <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingBag /> Carrinho</h2>
          <button onClick={onClose} className="p-2"><X /></button>
        </div>

        {/* Lista de Itens */}
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className="text-center text-gray-500 mt-10">Seu carrinho está vazio 🍪</p>
          ) : (
            items.map(item => (
              <div key={item.id} className="flex justify-between items-center border-b dark:border-gray-800 py-3">
                <div>
                  <p className="font-semibold">{item.quantity}x {item.name}</p>
                  <p className="text-sm text-gray-500">R$ {item.price.toFixed(2)}</p>
                </div>
                <button onClick={() => removeItem(item.id)} className="text-red-500 p-2"><Trash2 size={18}/></button>
              </div>
            ))
          )}
        </div>

        {/* Formulário de Checkout */}
        {items.length > 0 && (
          <form onSubmit={handleCheckout} className="p-4 border-t dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <div className="grid grid-cols-2 gap-2 mb-3">
              <Input required label="Seu Nome" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <Input required label="Telefone (WhatsApp)" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              <Input label="Quem te indicou?" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} placeholder="Opcional" />
              <Input required type="date" label="Data Desejada" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
            </div>
            
            <div className="mb-4 flex gap-4">
              <label className="flex items-center gap-2"><input type="radio" name="delivery" checked={formData.deliveryType === 'retirada'} onChange={() => setFormData({...formData, deliveryType: 'retirada'})} /> Retirada</label>
              <label className="flex items-center gap-2"><input type="radio" name="delivery" checked={formData.deliveryType === 'entrega'} onChange={() => setFormData({...formData, deliveryType: 'entrega'})} /> Entrega</label>
            </div>

            <div className="flex justify-between items-center mb-4 text-xl font-bold">
              <span>Total:</span>
              <span className="text-brand-dark dark:text-brand-light">R$ {total.toFixed(2)}</span>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Processando...' : 'Finalizar Pedido via WhatsApp'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
