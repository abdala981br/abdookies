import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, LayoutList, MessageSquareHeart, Gift, CalendarClock, Send, Zap, Instagram, MessageCircle, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { useStorefront } from '../hooks/useStorefront';
import { useCartStore } from '../hooks/useCartStore';
import { useOperations } from '../hooks/useOperations';
import { useCMS } from '../hooks/useCMS'; 
import { ProductCard } from '../components/storefront/ProductCard';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export const Storefront = () => {
  const navigate = useNavigate();
  const { products, loading, fetchActiveProducts, submitIdea } = useStorefront();
  const { pendingOrders, fetchPendingOrders } = useOperations();
  const { banners, fetchBanners } = useCMS(); 
  const { items } = useCartStore();
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [ideaForm, setIdeaForm] = useState({ name: '', type: 'sabor', text: '', canPublish: true });
  const [isSubmittingIdea, setIsSubmittingIdea] = useState(false);
  
  const [wiggle, setWiggle] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [initialLoad, setInitialLoad] = useState(true);

  const STORE_PHONE = "11952210115";
  const INSTAGRAM_HANDLE = "abdookies";

  useEffect(() => { fetchActiveProducts(); fetchPendingOrders(); fetchBanners(); }, [fetchActiveProducts, fetchPendingOrders, fetchBanners]);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  useEffect(() => {
    if (initialLoad) { setInitialLoad(false); return; }
    if (totalItems > 0) {
      setWiggle(true);
      setToastMessage('Item adicionado à sacola!');
      const wiggleTimer = setTimeout(() => setWiggle(false), 500); 
      const toastTimer = setTimeout(() => setToastMessage(''), 2500);
      return () => { clearTimeout(wiggleTimer); clearTimeout(toastTimer); };
    }
  }, [totalItems]);

  const handleIdeaSubmit = async (e) => {
    e.preventDefault();
    if (!ideaForm.name || ideaForm.name.trim() === '') return alert("Faltou o seu Nome! Conta pra gente quem você é 😊");
    if (!ideaForm.text || ideaForm.text.trim() === '') return alert("Ei, faltou escrever a sua ideia ou feedback na mensagem! 🍪");

    setIsSubmittingIdea(true);
    const success = await submitIdea(ideaForm);
    setIsSubmittingIdea(false);
    
    if (success) {
      alert("Sua mensagem foi enviada com sucesso! Muito obrigado ❤️");
      setIdeaForm({ name: '', type: 'sabor', text: '', canPublish: true });
    } else {
      alert("Oops! A nossa conexão com o forno caiu. Tente de novo!");
    }
  };

  const getReservedCount = (productName) => {
    let count = 0;
    pendingOrders.forEach(order => { if(order.items) order.items.forEach(item => { if (item.name === productName) count += item.quantity; }); });
    return count;
  };
  
  const todayStr = new Date().toISOString().split('T')[0];
  const readyToGo = products.filter(p => {
    const availableStock = (p.stock || 0) - getReservedCount(p.name);
    return availableStock > 0 && (!p.nextBatchDate || p.nextBatchDate <= todayStr) && p.visible;
  });
  const toOrder = products.filter(p => {
    const availableStock = (p.stock || 0) - getReservedCount(p.name);
    return (availableStock <= 0 || (p.nextBatchDate && p.nextBatchDate > todayStr)) && p.visible;
  });
  const soldOut = products.filter(p => !p.visible);

  // A LÓGICA DO CARROSSEL SUAVE E INTERATIVO
  const activeBanners = banners.filter(b => b.visible);
  const [currentBanner, setCurrentBanner] = useState(0);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = setInterval(() => { 
      setCurrentBanner(prev => (prev + 1) % activeBanners.length); 
    }, 6000); // Roda a cada 6 segundos pra dar tempo de ler
    return () => clearInterval(timer);
  }, [activeBanners.length]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col relative">
      
      <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 pointer-events-none ${toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
        <div className="bg-green-600 text-white px-4 py-2 rounded-full shadow-xl font-bold text-sm flex items-center gap-2">
          <CheckCircle2 size={18} /> {toastMessage}
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.</h1>
          <button onClick={() => setIsCartOpen(true)} className={`relative p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 transition-all ${wiggle ? 'scale-125 rotate-12 text-brand-dark' : 'scale-100 text-gray-800 dark:text-white'}`}>
            <ShoppingBag size={24} />
            {totalItems > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-lg">{totalItems}</span>}
          </button>
        </div>
        <div className="max-w-5xl mx-auto px-4 flex gap-4 mt-2">
          <button onClick={() => setActiveTab('menu')} className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === 'menu' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-400 dark:text-gray-500'}`}><LayoutList size={18} /> Cardápio</button>
          <button onClick={() => setActiveTab('mural')} className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === 'mural' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-400 dark:text-gray-500'}`}><MessageSquareHeart size={18} /> Mural da Comunidade</button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        
        {activeTab === 'menu' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-10">
            
            {/* O CARROSSEL (Sem sobras de fundo e bolinhas integradas) */}
            {activeBanners.length > 0 && (
              <div 
                className="mb-6 w-full min-h-[160px] md:min-h-[224px] rounded-[2rem] shadow-lg relative overflow-hidden cursor-pointer hover:shadow-2xl transition-shadow group" 
                onClick={() => navigate(`/evento/${activeBanners[currentBanner].slug}`)}
              >
                
                {/* CAMADAS DO CARROSSEL */}
                {activeBanners.map((banner, i) => (
                  <div 
                    key={banner.id}
                    // O absolute preenche 100% do espaço (inset-0)
                    className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out flex flex-col ${i === currentBanner ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
                  >
                     {/* Este wrapper força o HTML injetado a crescer (h-full e w-full) */}
                     <div className="w-full h-full [&>div]:w-full [&>div]:h-full" dangerouslySetInnerHTML={{ __html: banner.bannerCode }} />
                  </div>
                ))}

                {/* BOTÕES DE NAVEGAÇÃO FLUTUANDO DENTRO DO BANNER */}
                {activeBanners.length > 1 && (
                  <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-3 z-20 opacity-70 group-hover:opacity-100 transition-opacity">
                    {activeBanners.map((_, i) => (
                      <button 
                        key={i} 
                        onClick={(e) => { e.stopPropagation(); setCurrentBanner(i); }} 
                        className={`w-2.5 h-2.5 rounded-full transition-all duration-300 shadow-md ${i === currentBanner ? 'bg-white scale-125' : 'bg-white/40 hover:bg-white/70 border border-white/20'}`} 
                        aria-label={`Ir para o banner ${i + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
            {loading ? <p className="text-gray-500">Carregando fornadas...</p> : products.length === 0 ? <p className="text-gray-500">Nenhum cookie disponível no momento.</p> : (
              <>
                {readyToGo.length > 0 && (
                  <div className="bg-green-50 dark:bg-green-900/10 p-6 rounded-2xl border border-green-200 dark:border-green-900/30">
                    <h2 className="text-2xl font-black mb-2 text-green-600 dark:text-green-500 flex items-center gap-2"><Zap size={24} /> Pronta Entrega</h2>
                    <p className="text-sm text-green-800/70 dark:text-green-400 mb-6">Poucas unidades disponíveis para hoje! Corra antes que acabe.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {readyToGo.map(p => <ProductCard key={`ready-${p.id}`} product={{...p, isReadyToGo: true, availableStock: (p.stock || 0) - getReservedCount(p.name)}} />)}
                    </div>
                  </div>
                )}
                
                {toOrder.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white flex items-center gap-2"><CalendarClock size={24} className="text-brand-dark" /> Encomendar (Cardápio)</h2>
                    <p className="text-sm text-gray-500 mb-6">Reserve seus cookies favoritos para as próximas fornadas.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {toOrder.map(p => <ProductCard key={`order-${p.id}`} product={{...p, availableStock: (p.stock || 0) - getReservedCount(p.name)}} />)}
                    </div>
                  </div>
                )}

                {soldOut.length > 0 && (
                  <div className="pt-8 border-t border-gray-200 dark:border-gray-800 opacity-60">
                    <h2 className="text-xl font-bold mb-2 text-gray-500 dark:text-gray-400 flex items-center gap-2"><AlertCircle size={20} /> Fora do Cardápio</h2>
                    <p className="text-sm text-gray-400 mb-6">Estes sabores estão descansando e voltam em breve.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {soldOut.map(p => <ProductCard key={`soldout-${p.id}`} product={{...p, isSoldOut: true}} />)}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ... [O RESTANTE DO ARQUIVO: MURAL E FOOTER] ... */}
        {activeTab === 'mural' && (
          <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Card className="bg-brand-light/30 border-brand/20 dark:bg-brand-dark/20 dark:border-brand-dark/30 rounded-2xl">
              <h2 className="text-xl font-black text-brand-dark dark:text-brand-light flex items-center gap-2 mb-6"><Gift /> Programa Indique e Ganhe</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <p className="text-sm text-gray-500 mb-1">Nas suas primeiras 2 indicações bem-sucedidas:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">Você ganha 1 Mini Cookie</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <p className="text-sm text-gray-500 mb-1">Ao completar 5 indicações bem-sucedidas:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">Você ganha 1 Cookie Grande</p>
                </div>
              </div>
              <p className="text-sm mt-6 text-gray-600 dark:text-gray-400 border-l-2 border-brand-dark pl-3 font-medium">
                Como participar: O seu amigo precisa preencher o seu nome no campo "Quem indicou?" ao finalizar o pedido. Para estar elegível ao brinde, você já deve ser um cliente Abdookies (ter comprado pelo menos 1 Cookie Grande anteriormente). Prêmios resgatáveis apenas uma vez por marco atingido.
              </p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <Card className="rounded-2xl h-full flex flex-col">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><CalendarClock className="text-brand-dark" /> Eventos e Novidades</h2>
                <div className="bg-brand-light/10 dark:bg-gray-800 p-6 rounded-xl text-center border-2 border-dashed border-brand/30 dark:border-gray-700 flex-1 flex flex-col justify-center min-h-[200px]">
                  <p className="font-black text-xl text-gray-700 dark:text-gray-300 mb-3">Grandes coisas estão por vir.</p>
                  <p className="text-sm text-gray-500 font-medium leading-relaxed">Em breve teremos atualizações sobre os nossos novos eventos. Fique de olho e prepare-se para mais surpresas doces.</p>
                </div>
              </Card>

              <Card className="border-t-4 border-blue-500 rounded-2xl h-full">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><Send /> Caixa de Ideias e Feedbacks</h2>
                <div className="flex flex-col gap-4">
                  <Input label="Seu Nome Completo (ou @ do Instagram)" value={ideaForm.name} onChange={e => setIdeaForm({...ideaForm, name: e.target.value})} />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">O que você quer enviar?</label>
                    <select className="p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all cursor-pointer" value={ideaForm.type} onChange={e => setIdeaForm({...ideaForm, type: e.target.value})}>
                      <option value="sabor">Nova ideia de Sabor</option>
                      <option value="produto">Nova ideia de Produto</option>
                      <option value="feedback">Feedback ou Avaliação</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Sua mensagem</label>
                    <textarea rows={4} value={ideaForm.text} onChange={e => setIdeaForm({...ideaForm, text: e.target.value})} className="p-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all resize-none" placeholder={ideaForm.type === 'feedback' ? "Conta pra gente o que achou..." : "Eu adoraria um cookie sabor..."} />
                  </div>
                  
                  {ideaForm.type === 'feedback' && (
                    <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer pt-2 mt-1 border-t border-gray-100 dark:border-gray-800">
                      <input type="checkbox" checked={ideaForm.canPublish} onChange={e => setIdeaForm({...ideaForm, canPublish: e.target.checked})} className="w-4 h-4 text-brand rounded focus:ring-brand cursor-pointer mt-0.5 shrink-0" /> 
                      <span>Eu autorizo a publicação deste feedback nas redes sociais e materiais da marca.</span>
                    </label>
                  )}

                  <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleIdeaSubmit(e); }} disabled={isSubmittingIdea} className="relative z-10 mt-2 h-14 text-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-black flex items-center justify-center transition-all shadow-lg cursor-pointer w-full" style={{ WebkitTapHighlightColor: 'transparent' }}>
                    {isSubmittingIdea ? 'Enviando...' : 'Enviar para a Cozinha'}
                  </button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      <footer className="w-full bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-12 pb-safe">
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs">
                Assados com carinho, entregues com amor. O seu momento doce do dia.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-bold text-gray-800 dark:text-white uppercase tracking-wider mb-1">Fale com a gente</h3>
              <a href={`https://wa.me/55${STORE_PHONE}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-green-500 transition-colors w-max"><MessageCircle size={18} /> (11) 95221-0115</a>
              <a href={`https://instagram.com/${INSTAGRAM_HANDLE}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-pink-500 transition-colors w-max"><Instagram size={18} /> @{INSTAGRAM_HANDLE}</a>
              <a href="mailto:o.abdookie@gmail.com" className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-blue-500 transition-colors w-max"><Mail size={18} /> o.abdookie@gmail.com</a>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-bold text-gray-800 dark:text-white uppercase tracking-wider mb-1">Operação</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 flex flex-col gap-1">
                <span>📍 Retiradas na UNESP</span>
                <span>🛵 Entregas (Bela Vista e Vila Alemã)</span>
              </p>
            </div>
          </div>
          <div className="border-t border-gray-100 dark:border-gray-800 mt-8 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-400">
            <p>© {new Date().getFullYear()} Abdookies. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} storePhone={STORE_PHONE} />
    </div>
  );
};
