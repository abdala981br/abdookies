import React, { useState, useEffect } from 'react';
import { X, Trash2, ShoppingBag, Info, CalendarClock, HeartHandshake, Minus, Plus, AlertTriangle, FileText } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { Button } from '../ui/Button';
import { useCartStore } from '../../hooks/useCartStore';
import { useStorefront } from '../../hooks/useStorefront';

const MIN_DAYS_AHEAD_ORDER = 7; 
const ADMIN_UID = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

export const CartDrawer = ({ isOpen, onClose, storePhone }) => {
  const { items, addItem, removeItem, getCartTotal, clearCart } = useCartStore();
  const { submitOnlineOrder } = useStorefront(); 
  
  const [formData, setFormData] = useState({ name: '', phone: '', referredBy: '', deliveryType: 'retirada', date: '', notes: '', needsBefore: false });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderDetails, setLastOrderDetails] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  // A VARIÁVEL QUE GUARDA OS "PERÍODOS" BLOQUEADOS (Arrays de Objetos {startDate, endDate, reason})
  const [blockedPeriods, setBlockedPeriods] = useState([]);

  const total = getCartTotal();
  const [minDate, setMinDate] = useState('');
  const [maxDate, setMaxDate] = useState('');
  const [hasOutOfStock, setHasOutOfStock] = useState(false);

  // 1. BUSCA AS FOLGAS/FERIADOS DO FIREBASE NA HORA QUE ABRE A SACOLA!
  useEffect(() => {
    if (isOpen) {
      const fetchBlocked = async () => {
        try {
          const calSnap = await getDoc(doc(db, `admins/${ADMIN_UID}/config`, 'calendar'));
          if (calSnap.exists()) {
            setBlockedPeriods(calSnap.data().blockedPeriods || []);
          }
        } catch (error) { console.error("Erro ao puxar folgas:", error); }
      };
      fetchBlocked();
    }
  }, [isOpen]);
  
  // 2. LÓGICA MATEMÁTICA DE DATAS (Pronta Entrega vs Encomenda)
  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    let requiredMinDate = todayStr; 
    let requiredMaxDateObj = new Date();
    requiredMaxDateObj.setDate(requiredMaxDateObj.getDate() + 5); 
    
    let outOfStockFound = false;

    items.forEach(item => {
      const requestedQty = item.quantity;
      const availableQty = item.availableStock || 0; 
      const isExceedingStock = requestedQty > availableQty;

      if (!item.isReadyToGo || isExceedingStock) {
        outOfStockFound = true;
        let targetDateStr = '';
        
        if (item.nextBatchDate && item.nextBatchDate > todayStr) {
          targetDateStr = item.nextBatchDate;
        } else {
          const minAheadObj = new Date();
          minAheadObj.setDate(minAheadObj.getDate() + MIN_DAYS_AHEAD_ORDER); 
          targetDateStr = minAheadObj.toISOString().split('T')[0];
        }
        
        if (requiredMinDate < targetDateStr) {
          requiredMinDate = targetDateStr;
        }
        
        requiredMaxDateObj = new Date();
        requiredMaxDateObj.setDate(requiredMaxDateObj.getDate() + 21);
      }
    });

    setHasOutOfStock(outOfStockFound);
    setMinDate(requiredMinDate);
    setMaxDate(requiredMaxDateObj.toISOString().split('T')[0]);
    
    if (formData.date && (formData.date < requiredMinDate || formData.date > requiredMaxDateObj.toISOString().split('T')[0])) {
      setFormData(prev => ({ ...prev, date: '' }));
    }
  }, [items, formData.date]);

  // 3. A NOVA TRAVA INTELIGENTE DO CALENDÁRIO (Verifica Intervalos)
  const isDateBlocked = (selectedDate) => {
    if (!blockedPeriods || blockedPeriods.length === 0) return null;
    
    // Procura se a data escolhida cai DENTRO de algum período bloqueado
    const blockedReason = blockedPeriods.find(period => {
      return selectedDate >= period.startDate && selectedDate <= period.endDate;
    });

    return blockedReason; // Retorna o Objeto {startDate, endDate, reason} se achou, ou null se a data for livre.
  };

  const handleDateChange = (e) => {
    const selectedDate = e.target.value;
    
    const blockedReason = isDateBlocked(selectedDate);

    if (blockedReason) {
      // Se for apenas 1 dia de bloqueio, mostra a data. Se for um período, mostra "Do dia X ao Y".
      const isSingleDay = blockedReason.startDate === blockedReason.endDate;
      const dateText = isSingleDay 
        ? `o dia ${blockedReason.startDate.split('-').reverse().join('/')}` 
        : `do dia ${blockedReason.startDate.split('-').reverse().join('/')} ao dia ${blockedReason.endDate.split('-').reverse().join('/')}`;
        
      alert(`Atenção: Estamos indisponíveis ${dateText}. Motivo: ${blockedReason.reason}. Por favor, escolha outra data.`);
      setFormData(prev => ({ ...prev, date: '' })); 
    } else {
      setFormData(prev => ({ ...prev, date: selectedDate }));
    }
  };

  const handlePhoneChange = (e) => {
    const onlyNums = e.target.value.replace(/[^0-9]/g, '').slice(0, 11);
    setFormData(prev => ({...prev, phone: onlyNums}));
  };

  // 4. A TRAVA FINAL E ENVIO DO PEDIDO
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!formData.name.trim()) return alert("Por favor, preencha o seu Nome Completo.");
    if (!formData.phone.trim() || formData.phone.length < 10) return alert("Por favor, preencha um WhatsApp válido com DDD.");
    if (!formData.date) return alert("Por favor, escolha uma Data de entrega/retirada.");

    if (formData.date < minDate || formData.date > maxDate) {
      return alert(`A data não confere com as regras da loja. Escolha um dia entre ${minDate.split('-').reverse().join('/')} e ${maxDate.split('-').reverse().join('/')}.`);
    }
    
    // Confere DE NOVO se a pessoa tentou hackear e colocar o dia da sua folga
    const blockedReason = isDateBlocked(formData.date);
    if (blockedReason) {
      return alert(`O pedido não pode ser finalizado! Motivo: ${blockedReason.reason}. Escolha outro dia!`);
    }
    
    setIsSubmitting(true);
    try {
      const finalNotes = `${formData.needsBefore ? '[🚨 SOLICITOU PARA ANTES DO PRAZO] ' : ''}${formData.notes}`;
      const orderData = { customerInfo: { ...formData, notes: finalNotes }, items, total };
      
      const orderId = await submitOnlineOrder(orderData);

      let text = `*NOVO PEDIDO (Site)* - #${orderId.slice(0,5)}\n\n`;
      text += `*Cliente:* ${formData.name}\n`;
      text += `*WhatsApp:* ${formData.phone}\n`;
      if (formData.referredBy) text += `*Indicado por:* ${formData.referredBy}\n`;
      text += `*Tipo:* ${formData.deliveryType.toUpperCase()} para o dia ${formData.date.split('-').reverse().join('/')}\n`;
      
      if (formData.needsBefore) text += `\n🚨 *ALERTA: O cliente pediu o pedido ANTES da data prevista!*\n`;
      if (formData.notes) text += `\n📝 *OBS:* ${formData.notes}\n`;

      text += `\n*ITENS:*\n`;
      items.forEach(i => { 
        const status = i.quantity > (i.availableStock || 0) ? '(ENCOMENDA)' : '(PRONTA ENTREGA)';
        text += `• ${i.quantity}x ${i.name} ${status} - R$ ${(i.price * i.quantity).toFixed(2)}\n`; 
      });
      text += `\n*TOTAL ESTIMADO: R$ ${total.toFixed(2)}*`;

      setLastOrderDetails({ id: orderId.slice(0,5), name: formData.name, total });
      clearCart();
      setOrderSuccess(true);
      
      window.open(`https://wa.me/55${storePhone}?text=${encodeURIComponent(text)}`, '_blank');
    } catch (error) { 
      alert("Erro ao processar o pedido. Tente novamente."); 
    } finally { 
      setIsSubmitting(false); 
    }
  };

  const handleCloseAndReset = () => {
    setOrderSuccess(false);
    onClose();
  };

  const decreaseQuantity = (item) => {
    if (item.quantity > 1) addItem(item, -1);
    else setItemToDelete(item.id);
  };

  const confirmDelete = () => {
    removeItem(itemToDelete);
    setItemToDelete(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm p-0 md:p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-md h-full md:rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">
        
        {/* TELA DE SUCESSO */}
        {orderSuccess ? (
          <div className="absolute inset-0 z-10 bg-white dark:bg-gray-900 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center mb-6">
              <HeartHandshake size={40} />
            </div>
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">Pedido Recebido!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-8">Sua solicitação está conosco e logo será confirmada.</p>
            
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl w-full mb-8 border border-gray-100 dark:border-gray-700">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mb-1">Resumo da Solicitação</p>
              <div className="flex justify-between text-sm text-gray-500 mb-1"><span>Pedido:</span><span className="font-bold">#{lastOrderDetails?.id}</span></div>
              <div className="flex justify-between text-sm text-gray-500"><span>Valor Estimado:</span><span className="font-bold text-brand-dark">R$ {lastOrderDetails?.total.toFixed(2)}</span></div>
            </div>

            <p className="text-xs text-gray-500 italic mb-8 px-2 font-medium">Aguarde o nosso contato pelo WhatsApp para a confirmação dos detalhes e do pagamento. Recebemos o seu pedido com segurança.</p>
            <Button onClick={handleCloseAndReset} className="w-full h-14 text-lg">Voltar para a Loja</Button>
          </div>
        ) : (
          
          /* CARRINHO DE COMPRAS */
          <div className="flex flex-col h-full">
            <div className="p-4 flex justify-between items-center border-b border-gray-100 dark:border-gray-800 shrink-0">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800 dark:text-white"><ShoppingBag /> Sua Sacola</h2>
              <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-full hover:bg-gray-200"><X size={20}/></button>
            </div>

            {/* LISTA DE ITENS */}
            <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-gray-900 relative">
              
              {/* MODAL INTERNO DE REMOÇÃO */}
              {itemToDelete && (
                <div className="absolute inset-0 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center p-6 animate-in fade-in duration-200">
                  <p className="font-bold text-gray-800 dark:text-white mb-4 text-center">Remover o item da sacola?</p>
                  <div className="flex gap-3 w-full">
                    <Button onClick={() => setItemToDelete(null)} className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300 border-none">Cancelar</Button>
                    <Button onClick={confirmDelete} className="flex-1 bg-red-500 text-white hover:bg-red-600 border-none">Remover</Button>
                  </div>
                </div>
              )}

              {items.length === 0 ? <p className="text-center text-gray-500 mt-10 font-medium">Sua sacola está vazia.</p> : items.map(item => {
                const isExceedingStock = item.quantity > (item.availableStock || 0);

                return (
                <div key={item.id} className="flex flex-col border-b border-gray-100 dark:border-gray-800 py-3 gap-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-gray-800 dark:text-white text-base leading-tight">{item.name}</p>
                      {item.isReadyToGo && !isExceedingStock ? (
                        <p className="text-[9px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-1.5 py-0.5 rounded mt-1 inline-flex items-center font-bold">PRONTA ENTREGA</p>
                      ) : (
                        <p className="text-[9px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-1.5 py-0.5 rounded mt-1 inline-flex items-center gap-1 font-bold">
                          <CalendarClock size={10}/> SOB ENCOMENDA {isExceedingStock ? '(Excedeu Estoque)' : ''}
                        </p>
                      )}
                    </div>
                    <span className="text-sm text-brand-dark font-black">R$ {(item.price * item.quantity).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-800/50 px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => decreaseQuantity(item)} className="p-1 bg-white dark:bg-gray-700 rounded text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-600 hover:text-brand"><Minus size={14}/></button>
                      <span className="font-black text-gray-800 dark:text-white min-w-[15px] text-center text-sm">{item.quantity}</span>
                      <button type="button" onClick={() => addItem(item, 1)} className="p-1 bg-white dark:bg-gray-700 rounded text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 dark:border-gray-600 hover:text-brand"><Plus size={14}/></button>
                    </div>
                    <button type="button" onClick={() => setItemToDelete(item.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                  </div>
                </div>
              )})}
            </div>

            {/* FORMULÁRIO DE CHECKOUT COMPACTO */}
            {items.length > 0 && (
              <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shrink-0">
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-3">
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome Completo</label>
                    <input type="text" value={formData.name} onChange={e => setFormData(prev => ({...prev, name: e.target.value}))} className="p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:border-brand" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">WhatsApp (DDD)</label>
                    <input type="tel" inputMode="numeric" value={formData.phone} onChange={handlePhoneChange} placeholder="Ex: 11999999999" className="p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:border-brand" />
                  </div>
                  <div className="flex flex-col gap-0.5 col-span-2">
                    <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Quem indicou? (Opcional)</label>
                    <input type="text" value={formData.referredBy} onChange={e => setFormData(prev => ({...prev, referredBy: e.target.value}))} className="p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:border-brand" />
                  </div>
                </div>

                <div className="flex gap-2 items-center justify-between mb-2 bg-gray-50 dark:bg-gray-800 p-2 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col w-1/2 pr-2 border-r border-gray-200 dark:border-gray-700">
                    <label className="text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-wider">Data do Pedido</label>
                    <input type="date" min={minDate} max={maxDate} value={formData.date} onChange={handleDateChange} className="bg-transparent text-sm font-bold text-gray-900 dark:text-white outline-none" />
                  </div>
                  <div className="flex flex-col gap-1 w-1/2 pl-2">
                    <label className="flex items-center gap-1.5 cursor-pointer text-sm font-bold text-gray-700 dark:text-gray-300"><input type="radio" name="delivery" className="text-brand w-3 h-3" checked={formData.deliveryType === 'retirada'} onChange={() => setFormData(prev => ({...prev, deliveryType: 'retirada'}))} /> Retirar na Unesp</label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-sm font-bold text-gray-700 dark:text-gray-300"><input type="radio" name="delivery" className="text-brand w-3 h-3" checked={formData.deliveryType === 'entrega'} onChange={() => setFormData(prev => ({...prev, deliveryType: 'entrega'}))} /> Receber (Tx. R$2)</label>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="flex items-center gap-2 cursor-pointer mb-2 text-xs font-bold text-gray-600 dark:text-gray-400">
                    <input type="checkbox" checked={formData.needsBefore} onChange={e => setFormData(prev => ({...prev, needsBefore: e.target.checked}))} className="w-3.5 h-3.5 rounded text-brand focus:ring-brand" />
                    Queria o pedido ANTES dessa data (Sujeito a análise)
                  </label>
                  <div className="flex flex-col gap-0.5 relative">
                    <FileText size={14} className="absolute top-2.5 left-2 text-gray-400" />
                    <textarea rows={2} value={formData.notes} onChange={e => setFormData(prev => ({...prev, notes: e.target.value}))} className="pl-7 p-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white outline-none focus:border-brand resize-none" placeholder="Adicionar observações..." />
                  </div>
                </div>

                <div className="flex justify-between items-center mb-3 border-t border-gray-200 dark:border-gray-800 pt-3">
                  <span className="text-sm font-bold text-gray-500">Total Estimado</span>
                  <span className="text-2xl font-black text-brand-dark">R$ {total.toFixed(2)}</span>
                </div>

                <button 
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleCheckout(e); }} 
                  disabled={isSubmitting} 
                  className="w-full h-14 text-lg bg-brand hover:bg-brand-dark text-yellow-950 hover:text-white rounded-xl font-black flex items-center justify-center transition-all shadow-lg cursor-pointer relative z-50"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  {isSubmitting ? 'Processando...' : 'Finalizar Pedido'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
