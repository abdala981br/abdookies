import React, { useEffect, useState } from 'react';
import { ShoppingBag, LayoutListItems = items.reduce((acc, item) => acc + item.quantity, 0);

  // Sempre, MessageSquareHeart, Gift, CalendarClock, Send, Zap, CheckCircle2 } from 'lucide-react que os itens mudarem, treme a sacola E mostra o Toast
  useEffect(() => {
    if (totalItems >';
import { useStorefront } from '../hooks/useStorefront';
import { useCartStore } from '../hooks/useCartStore';
import { useOperations } from '../hooks/useOperations';
import { ProductNós vamos colocar um aviso verde flutuante que aparece e some quando a pessoa clica no botão "Comprar".
 0) {
      setWiggle(true);
      setToastMessage('Item adicionado à sacola!');
Card } from '../components/storefront/ProductCard';
import { CartDrawer } from '../components/storefront      
      const wiggleTimer = setTimeout(() => setWiggle(false), 500); 
      const toastTimer = setTimeout/CartDrawer';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export const Storefront = () => {
  const { products, loading, fetch(() => setToastMessage(''), 2500); // Some depois de 2,5 segundos
      Abra o arquivo `src/pages/Storefront.jsx`, apague e cole:

```javascript
import React, { useEffect, useState } from 'react';
import { ShoppingBag, LayoutList, MessageSquareHeart, Gift, CalendarClock, Send, Zap, CheckCircle2 } from 'lucide-react';
import { useStorefront } from '../hooks/useStorefront';
import { useCartStore } from '../hooks/useCartStore';
import { useOperations } from '../hooks/useOperations';
import { ProductCard } from '../components/storefront/ProductCard';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export const Storefront = () => {
  const { products, loading, fetchActiveProducts, submitIdea } = useStorefront();
  const { pendingOrders, fetchPendingOrders } = useOperations();
  const { items } = useCartStore();
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [ideaForm, setIdeaForm] = useState({ name: '', type: 'sabor', text: '', canPublish: true });
  const [isSubmittingIdea, setIsSubmittingIdea] = useState(false);
  
  // ESTADOS DE ANIMAÇÃO E TOAST
  const [wiggle, setWiggle] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => { fetchActiveProducts(); fetchPendingOrders(); }, [fetchActiveProducts, fetchPendingOrders]);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  // GATILHO DA ANIMAÇÃO E DA NOTIFICAÇÃO
  useEffect(() => {
    if (totalItems > 0) {
      setWiggle(true);
      setTimeoutActiveProducts, submitIdea } = useStorefront();
  const { pendingOrders, fetchPendingOrders } = useOperations();
  const { items } = useCartStore();
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
(() => setWiggle(false), 500); 
      
      // MOSTRA A NOTIFICAÇÃO FLUT  const [ideaForm, setIdeaForm] = useState({ name: '', type: 'sabor', text:UANTE
      setToastMessage('Adicionado à sacola!');
      const timer = setTimeout(() => setToastMessage '', canPublish: true });
  const [isSubmittingIdea, setIsSubmittingIdea] = useState(false
      return () => { clearTimeout(wiggleTimer); clearTimeout(toastTimer); }
    }
  }, [totalItems]);

  const handleIdeaSubmit = async (e) => {
    e.preventDefault();
    if (!ideaForm.name || ideaForm.name.trim() === '') return alert("Faltou o seu Nome(''), 2000); // Some depois de 2 segundos
      return () => clearTimeout(timer);
    }
  }, [totalItems]);

  const handleIdeaSubmit = async (e) => {
    e);
  const [wiggle, setWiggle] = useState(false);
  
  // ESTADO DA NOTIFICAÇÃO (! Conta pra gente quem você é.");
    if (!ideaForm.text || ideaForm.text.trim() === '') return alert("Ei.preventDefault();
    if (!ideaForm.name || ideaForm.name.trim() === '') return alert(", faltou escrever a sua ideia ou feedback na mensagem!");

    setIsSubmittingIdea(true);
    const success = await submitIdea(ideaForm);
    setIsSubmittingIdea(false);
    
    if (success) {
TOAST)
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => { fetch      alert("Sua mensagem foi enviada com sucesso! Muito obrigado.");
      setIdeaForm({ name: '', type: 'sabor', textFaltou o seu Nome! Conta pra gente quem você é.");
    if (!ideaForm.text || ideaForm.text.ActiveProducts(); fetchPendingOrders(); }, [fetchActiveProducts, fetchPendingOrders]);

  const totalItems = items: '', canPublish: true });
    } else {
      alert("Oops! A nossa conexão com o fornotrim() === '') return alert("Faltou escrever a sua ideia ou feedback na mensagem.");

    setIsSubmitting caiu. Tente de novo!");
    }
  };

  const getReservedCount = (productName)Idea(true);
    const success = await submitIdea(ideaForm);
    setIsSubmittingIdea(false => {
    let count = 0;
    pendingOrders.forEach(order => { if(order.);
    
    if (success) {
      alert("Mensagem enviada com sucesso! Agradecemos oitems) order.items.forEach(item => { if (item.name === productName) count += item.quantity; }); });
    return.reduce((acc, item) => acc + item.quantity, 0);
  
  // Use um ref carinho.");
      setIdeaForm({ name: '', type: 'sabor', text: '', canPublish: count;
  };
  
  const todayStr = new Date().toISOString().split('T')[0]; true });
    } else {
      alert("Erro na conexão. Tente novamente mais tarde.");
    }
  };
  
  const readyToGo = products.filter(p => {
    const reserved = getReservedCount(

  const getReservedCount = (productName) => {
    let count = 0;
    pendingp.name);
    const availableStock = (p.stock || 0) - reserved;
    returnOrders.forEach(order => { if(order.items) order.items.forEach(item => { if ( availableStock > 0 && (!p.nextBatchDate || p.nextBatchDate <= todayStr);
  item.name === productName) count += item.quantity; }); });
    return count;
  };
  });
  
  const toOrder = products;

  return (
    <div className="min-h
  const todayStr = new Date().toISOString().split('T')[0];
  
  const readyToGo-screen bg-gray-50 dark:bg-gray-900 pb-20 relative">
      
      {/* TO = products.filter(p => {
    const reserved = getReservedCount(p.name);
    const availableStock = (p.stock || 0) - reserved;
    return availableStock > 0 && (!AST DE NOTIFICAÇÃO */}
      <div className={`fixed top-20 left-1/2 -p.nextBatchDate || p.nextBatchDate <= todayStr);
  });
  
  const totranslate-x-1/2 z-50 transition-all duration-300 pointer-events-none ${toastMessage ?Order = products;

  return (
    <div className="min-h-screen bg-gray-5 para saber se é a primeira vez que a página carrega ou se foi uma ação do usuário
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    if (initialLoad) { 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
        <div className="
      setInitialLoad(false);
      return;
    }
    if (totalItems > 0) {
      setWiggle(true);
      setToastMessage('Item adicionado à sacola!');
      setTimeout(() => setWiggle(false), 500); 
      setTimeout(() => setToastMessage(''), 2500); // Some depois de 2.5 segundos
    }
  }, [totalItems]); // Removido initialLoad das dependências para evitar loop

  const handleIdeaSubmit = async (e) => {
    e.preventDefault();
    if (!ideaForm.name || ideaForm.name.trim() === '') return alert("Faltou o seu Nome! Conta pra gente quem você é.");
    if (!ideaForm.text || ideaForm.text.trim() === '') return alert("Ei0 dark:bg-gray-900 pb-20 relative">
      
      {/* NOTIFICAÇÃO FLUTUANTE (TOAST) */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -bg-green-600 text-white px-4 py-2 rounded-full shadow-xl font-bold text, faltou escrever a sua ideia ou feedback na mensagem!");

    setIsSubmittingIdea(true);
    const success = await submitIdea(ideaForm);
    setIsSubmittingIdea(false);
    
    if (translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4-sm flex items-center gap-2">
          <CheckCircle2 size={18} /> {toastMessage}
        success) {
      alert("Sua mensagem foi enviada com sucesso! Muito obrigado pela ajuda.");
      setIdeaForm({ name</div>
      </div>

      <header className="sticky top-0 z-40 bg-white/80 duration-300">
          <div className="bg-gray-900 dark:bg-gray-1: '', type: 'sabor', text: '', canPublish: true });
    } else {
      alert dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-00 text-white dark:text-gray-900 px-4 py-2 rounded-full shadow("Oops! A nossa conexão com o forno caiu. Tente de novo!");
    }
  };

  200 dark:border-gray-800">
        <div className="max-w-5-xl flex items-center gap-2 text-sm font-bold">
            <CheckCircle2 size={16} className="text-const getReservedCount = (productName) => {
    let count = 0;
    pendingOrders.xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1green-400 dark:text-green-600" />
            {toastMessage}
          </div>
         className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.forEach(order => { if(order.items) order.items.forEach(item => { if (item.name === productName) count += item</h1>
          <button onClick={() => setIsCartOpen(true)} className={`relative p-2 bg-gray-</div>
      )}

      <header className="sticky top-0 z-40 bg-white/80100 dark:bg-gray-800 rounded-full hover:bg-gray-200 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-.quantity; }); });
    return count;
  };
  
  const todayStr = new Date().toISOString().split('T')[0];
  
  const readyToGo = products.filter(p => {
 transition-all ${wiggle ? 'scale-125 rotate-12 text-brand-dark' :200 dark:border-gray-800">
        <div className="max-w-5    const reserved = getReservedCount(p.name);
    const availableStock = (p.stock ||  'scale-100 text-gray-800 dark:text-white'}`}>
            <Shoppingxl mx-auto px-4 h-16 flex items-center justify-between">
          <h10) - reserved;
    return availableStock > 0 && (!p.nextBatchDate || p.next className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.Bag size={24} />
            {totalItems > 0 && <span className="absolute -top-BatchDate <= todayStr);
  });
  
  const toOrder = products;

  return (
</h1>
          <button onClick={() => setIsCartOpen(true)} className={`relative p-2 bg-gray-    <div className="min-h-screen bg-gray-50 dark:bg-gray-901 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5100 dark:bg-gray-800 rounded-full hover:bg-gray-200 flex items-center justify-center rounded-full shadow-lg">{totalItems}</span>}
          </button>0 pb-20 relative">
      
      {/* TOAST NOTIFICATION FLUTUANTE */}
       transition-all ${wiggle ? 'scale-125 rotate-12 text-brand-dark' :
        </div>
        <div className="max-w-5xl mx-auto px-4 flex gap- 'scale-100 text-gray-800 dark:text-white'}`}>
            <Shopping{toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z4 mt-2">
          <button onClick={() => setActiveTab('menu')} className={`pb-3 font-Bag size={24} />
            {totalItems > 0 && <span className="absolute -top-bold flex items-center gap-2 transition-colors ${activeTab === 'menu' ? 'text-brand--50 animate-in slide-in-from-top-10 fade-in duration-300">
          <div className="1 -right-1 bg-red-500 text-white text-[10px] font-bolddark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-40 w-5 h-5 flex items-center justify-center rounded-full shadow-lg">{totalItems}</span>0 dark:text-gray-500'}`}><LayoutList size={18} /> Cardápiobg-green-600 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap</button>
          <button onClick={() => setActiveTab('mural')} className={`pb-3 font-bold-2 font-bold text-sm">
            <CheckCircle2 size={18} /> {toastMessage}
          </button>
        </div>
        <div className="max-w-5xl mx-auto px-4 flex gap- flex items-center gap-2 transition-colors ${activeTab === 'mural' ? 'text-brand-}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-404 mt-2">
          <button onClick={() => setActiveTab('menu')} className={`pb-3 font-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : ' bg-white/80 dark:bg-gray-900/80 backdrop-blur-md borderbold flex items-center gap-2 transition-colors ${activeTab === 'menu' ? 'text-brand--b border-gray-200 dark:border-gray-800">
        <div classNametext-gray-400 dark:text-gray-500'}`}><MessageSquareHeart size={dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-40="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between18} /> Mural da Comunidade</button>
        </div>
      </header>

      <main className0 dark:text-gray-500'}`}><LayoutList size={18} /> Cardápio">
          <h1 className="text-2xl font-black text-brand-dark dark:text-="max-w-5xl mx-auto px-4 py-8">
        {activeTab === 'menu' && (</button>
          <button onClick={() => setActiveTab('mural')} className={`pb-3 font-boldbrand">Abdookies.</h1>
          <button onClick={() => setIsCartOpen(true)} className={`relative p-2 bg-
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex- flex items-center gap-2 transition-colors ${activeTab === 'mural' ? 'text-brand-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-2col gap-10">
            {loading ? <p className="text-gray-500">Cardark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : '00 transition-all ${wiggle ? 'scale-125 rotate-12 text-brand-darkregando fornadas...</p> : products.length === 0 ? <p className="text-gray-5text-gray-400 dark:text-gray-500'}`}><MessageSquareHeart size={' : 'scale-100 text-gray-800 dark:text-white'}`}>
            00">Nenhum cookie disponível no momento.</p> : (
              <>
                {readyToGo.18} /> Mural da Comunidade</button>
        </div>
      </header>

      <main className<ShoppingBag size={24} />
            {totalItems > 0 && <span className="absolute -length > 0 && (
                  <div className="bg-green-50 dark:bg-green-top-1 -right-1 bg-red-500 text-white text-[10px] font="max-w-5xl mx-auto px-4 py-8">
        {activeTab === 'menu' && (900/10 p-6 rounded-2xl border border-green-200 dark:border-bold w-5 h-5 flex items-center justify-center rounded-full shadow-lg">{totalItems
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex--green-900/30">
                    <h2 className="text-2xl font-black}</span>}
          </button>
        </div>
        <div className="max-w-5xl mx mb-2 text-green-600 dark:text-green-500 flex items-center gap-2"><Zap size={24} /> Pronta Entrega</h2>
                    <p className="text-smcol gap-10">
            {loading ? <p className="text-gray-500">Carregando fornadas...</p> : products.length === 0 ? <p className="text-gray-5-auto px-4 flex gap-4 mt-2">
          <button onClick={() => setActiveTab('menu00">Nenhum cookie disponível no momento.</p> : (
              <>
                {readyToGo.')} className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === ' text-green-800/70 dark:text-green-400 mb-6">Poulength > 0 && (
                  <div className="bg-green-50 dark:bg-green-cas unidades disponíveis para hoje! Corra antes que acabe.</p>
                    <div className="grid grid-menu' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand'900/10 p-6 rounded-2xl border border-green-200 dark:border : 'text-gray-400 dark:text-gray-500'}`}><LayoutList sizecols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {-green-900/30">
                    <h2 className="text-2xl font-black={18} /> Cardápio</button>
          <button onClick={() => setActiveTab('mural')}readyToGo.map(p => {
                        const available = (p.stock || 0) - getReserved mb-2 text-green-600 dark:text-green-500 flex items-center gapCount(p.name);
                        return <ProductCard key={`ready-${p.id}`} product={{...p, isReadyToGo: true, availableStock: available}} />
                      })}
                    </div>
                  </div>
                 className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === 'mural' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark-2"><Zap size={24} /> Pronta Entrega</h2>
                    <p className="text-sm dark:border-brand' : 'text-gray-400 dark:text-gray-500)}
                
                <div>
                  <h2 className="text-2xl font-bold mb-2 text text-green-800/70 dark:text-green-400 mb-6">Poucas unidades disponíveis para hoje! Corra antes que acabe.</p>
                    <div className="grid grid-'}`}><MessageSquareHeart size={18} /> Mural da Comunidade</button>
        </div>
      -gray-800 dark:text-white flex items-center gap-2"><CalendarClock size={24} className="text-brand-dark" /> Encomendar (Cardápio)</h2>
                  <pcols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {readyToGo.map(p => {
                        const available = (p.stock || 0) - getReserved</header>

      {/* O MAIN E O RESTO DO CÓDIGO CONTINUAM EXATAMENTE IGUAIS... */}
 className="text-sm text-gray-500 mb-6">Reserve seus cookies favoritos para as próximas fornCount(p.name);
                        return <ProductCard key={`ready-${p.id}`} product={{...padas.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {toOrder.map(p => {
                      const      <main className="max-w-5xl mx-auto px-4 py-8">
        
, isReadyToGo: true, availableStock: available}} />
                      })}
                    </div>
                  </div>
                        {activeTab === 'menu' && (
          <div className="animate-in fade-in slide-in-from-bottom-4)}
                
                <div>
                  <h2 className="text-2xl font-bold mb-2 text available = (p.stock || 0) - getReservedCount(p.name);
                      return <Product duration-500 flex flex-col gap-10">
            {loading ? <p className="text-gray-500">Carregando fornadas...</p> : products.length === 0 ? <-gray-800 dark:text-white flex items-center gap-2"><CalendarClock size={2Card key={`order-${p.id}`} product={{...p, availableStock: available}} />
                    })}
p className="text-gray-500">Nenhum cookie disponível no momento.</p> : (
4} className="text-brand-dark" /> Encomendar (Cardápio)</h2>
                  <p                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ... [O M className="text-sm text-gray-500 mb-6">Reserve seus cookies favoritos para as próximas fornadas.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg              <>
                {readyToGo.length > 0 && (
                  <div className="bg-green-:grid-cols-3 gap-6">
                    {toOrder.map(p => {
                      const50 dark:bg-green-900/10 p-6 rounded-2xl border border-URAL CONTINUA IGUAL, SÓ CORTEI PRA CABER AQUI] ... */}
        {activeTab === 'mural' available = (p.stock || 0) - getReservedCount(p.name);
                      return <Productgreen-200 dark:border-green-900/30">
                    <h2 className && (
          <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4Card key={`order-${p.id}`} product={{...p, availableStock: available}} />
                    })}
="text-2xl font-black mb-2 text-green-600 dark:text-green- duration-500">
            {/* INTACTO */}
             <Card className="bg-brand-                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab ===500 flex items-center gap-2"><Zap size={24} /> Pronta Entrega</h2>
                    <p className="text-sm text-green-800/70 dark:text-green-light/30 border-brand/20 dark:bg-brand-dark/20 dark:border- 'mural' && (
          <div className="flex flex-col gap-8 animate-in fade-400 mb-6">Poucas unidades disponíveis para hoje! Corra antes que acabe.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-brand-dark/30 rounded-2xl">
              <h2 className="text-xl font-black text-brand-dark dark:text-brand-light flex items-center gap-2 mb-6"><Giftin slide-in-from-bottom-4 duration-500">
            {/* O RESTO DO MURAL FICA EXATAMENTE IGUAL */}
            <Card className="bg-brand-light/30 border-brand/3 gap-6">
                      {readyToGo.map(p => {
                        const available = (p. /> Programa Indique e Ganhe</h2>
              <div className="grid grid-cols-1 md:grid-20 dark:bg-brand-dark/20 dark:border-brand-dark/30 rounded-stock || 0) - getReservedCount(p.name);
                        return <ProductCard key={`ready-${cols-2 gap-4">
                <div className="bg-white dark:bg-gray-802xl">
              <h2 className="text-xl font-black text-brand-dark dark:textp.id}`} product={{...p, isReadyToGo: true, availableStock: available}} />
                      })}0 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray--brand-light flex items-center gap-2 mb-6"><Gift /> Programa Indique e Ganhe</h2>
              <div className="grid
                    </div>
                  </div>
                )}
                
                <div>
                  <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white flex items-center gap700">
                  <p className="text-sm text-gray-500 mb-1"> grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg--2"><CalendarClock size={24} className="text-brand-dark" /> Encomendar (CardA cada 2 amigos que comprarem indicando seu nome:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">Você ganha 1 Mini Cookie</white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                  <p className="text-sm text-gray-500 mb-1">A cada 2 amigos que comprarem indicando seu nome:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-lightápio)</h2>
                  <p className="text-sm text-gray-500 mb-6">Reserve seus cookies favoritos para as próximas fornadas.</p>
                  <div className="grid grid-cols-1p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-70 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {toOrder.0">
                  <p className="text-sm text-gray-500 mb-1">A cada">Você ganha 1 Mini Cookie</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-10map(p => {
                      const available = (p.stock || 0) - getReservedCount(p.name);
                      return <ProductCard key={`order-${p.id}`} product={{...p, availableStock 5 amigos que comprarem indicando seu nome:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">Você ganha 1 Cookie Grande</p>0 dark:border-gray-700">
                  <p className="text-sm text-gray-
                </div>
              </div>
              <p className="text-sm mt-6 italic text-gray-600 dark:text-gray-400 border-l-2 border-brand-dark pl-3: available}} />
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'mural' && (
          <div className="flex flex-col500 mb-1">A cada 5 amigos que comprarem indicando seu nome:</p>
                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">Você ganha 1 Cookie Grande</p>
                </div>
              </div>
              <p className="text-sm gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">">
                Regra: O seu amigo precisa colocar o seu nome no campo "Quem te indicou?" no momento
            <Card className="bg-brand-light/30 border-brand/20 dark:bg- em que ele estiver fechando o pedido. Para resgatar o brinde, você precisa adicionar um cookie na sua mt-6 italic text-gray-600 dark:text-gray-400 border-l-brand-dark/20 dark:border-brand-dark/30 rounded-2xl">
              < sacola.
              </p>
            </Card>

            <div className="grid grid-cols-2 border-brand-dark pl-3">Regra: O seu amigo precisa colocar o seu nome no campo "Quem te indich2 className="text-xl font-black text-brand-dark dark:text-brand-light flex items1 md:grid-cols-2 gap-8 items-start">
              <Card className="rounded-2xl h-full flex flex--center gap-2 mb-6"><Gift /> Programa Indique e Ganhe</h2>
              <div className="col">
                <h2 className="text-lg font-bold text-gray-800 dark:ou?" no fechamento do pedido. Para resgatar, você precisa adicionar um cookie na sua sacola.</p>
            </Cardgrid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bgtext-white flex items-center gap-2 mb-4"><CalendarClock className="text-brand-dark"-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray /> Eventos e Novidades</h2>
                <div className="bg-brand-light/10 dark:bg>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <Card className="rounded-2xl h-full flex flex-col">
                <-100 dark:border-gray-700">
                  <p className="text-sm text-gray-800 p-6 rounded-xl text-center border-2 border-dashed border-brand-gray-500 mb-1">A cada 2 amigos que comprarem indicando seu nome:</p/30 dark:border-gray-700 flex-1 flex flex-col justify-center min->
                  <p className="font-black text-lg text-brand-dark dark:text-brand-h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><CalendarClock className="text-brand-dark" /> Eventos e Novidades</h2>
                <div className="bg-brand-light/10 dark:bg-gray-80h-[200px]">
                  <p className="font-black text-xl text-gray-700 dark:text-graylight">Você ganha 1 Mini Cookie</p>
                </div>
                <div className="bg-white0 p-6 rounded-xl text-center border-2 border-dashed border-brand/30 dark:-300 mb-3">Grandes coisas estão por vir.</p>
                  <p className="text dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-1border-gray-700 flex-1 flex flex-col justify-center min-h-[200-sm text-gray-500 font-medium leading-relaxed">Em breve teremos atualizações sobre os00 dark:border-gray-700">
                  <p className="text-sm text-graypx]">
                  <p className="font-black text-xl text-gray-700 dark:text nossos novos eventos. Fique de olho e prepare-se para mais surpresas doces.</p>
                </div>-500 mb-1">A cada 5 amigos que comprarem indicando seu nome:</p>
-gray-300 mb-3">Grandes coisas estão por vir.</p>
                  <p className
              </Card>

              <Card className="border-t-4 border-blue-500 rounded                  <p className="font-black text-lg text-brand-dark dark:text-brand-light">="text-sm text-gray-500 font-medium leading-relaxed">Em breve teremos atualizações-2xl h-full">
                <h2 className="text-lg font-bold text-gray-Você ganha 1 Cookie Grande</p>
                </div>
              </div>
              <p className="text- sobre os nossos novos eventos. Fique de olho e prepare-se para mais surpresas doces.</p>
800 dark:text-white flex items-center gap-2 mb-4"><Send /> Caixa de Idesm mt-6 italic text-gray-600 dark:text-gray-400 border-l                </div>
              </Card>

              <Card className="border-t-4 border-blue-50ias e Feedbacks</h2>
                <div className="flex flex-col gap-4">
                  <Input label-2 border-brand-dark pl-3">
                Regra: O seu amigo precisa colocar o seu nome0 rounded-2xl h-full">
                <h2 className="text-lg font-bold text-="Seu Nome (ou apelido)" value={ideaForm.name} onChange={e => setIdeaForm({... no campo "Quem te indicou?" no momento em que ele estiver fechando o pedido. Para resgatar ogray-800 dark:text-white flex items-center gap-2 mb-4"><Send /> Caixa brinde, você precisa adicionar um cookie na sua sacola.
              </p>
            </Card>
ideaForm, name: e.target.value})} />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text de Ideias e Feedbacks</h2>
                <div className="flex flex-col gap-4">
                  <            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-startInput label="Seu Nome (ou apelido)" value={ideaForm.name} onChange={e => setIdeaForm({...ideaForm, name:">
              <Card className="rounded-2xl h-full flex flex-col">
                <h2-gray-300">O que você quer enviar?</label>
                    <select value={ideaForm.type} onChange e.target.value})} />
                  <div className="flex flex-col gap-1">
                    < className="text-lg font-bold text-gray-800 dark:text-white flex items-center={e => setIdeaForm({...ideaForm, type: e.target.value})} className="p-3 borderlabel className="text-sm font-medium text-gray-700 dark:text-gray-30 gap-2 mb-4"><CalendarClock className="text-brand-dark" /> Eventos e Novidades</h2> border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:
                <div className="bg-brand-light/10 dark:bg-gray-800 pbg-gray-800 text-gray-900 dark:text-white focus:outline-none0">O que você quer enviar?</label>
                    <select value={ideaForm.type} onChange={e => setIdeaForm({...idea-6 rounded-xl text-center border-2 border-dashed border-brand/30 dark:border- focus:ring-2 focus:ring-brand focus:border-transparent transition-all cursor-pointer">
                      Form, type: e.target.value})} className="p-3 border border-gray-300 darkgray-700 flex-1 flex flex-col justify-center min-h-[200px]"><option value="sabor">Nova ideia de Sabor</option>
                      <option value="produto">Nova:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text ideia de Produto</option>
                      <option value="feedback">Feedback ou Avaliação</option>
                    </
                  <p className="font-black text-xl text-gray-700 dark:text-gray-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-300 mb-3">Grandes coisas estão por vir.</p>
                  <p className="textselect>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className-brand focus:border-transparent transition-all cursor-pointer">
                      <option value="sabor">Nova ideia de S-sm text-gray-500 font-medium leading-relaxed">Em breve teremos atualizações sobre os="text-sm font-medium text-gray-700 dark:text-gray-300">abor</option>
                      <option value="produto">Nova ideia de Produto</option>
                      <option value nossos novos eventos. Fique de olho e prepare-se para mais surpresas doces.</p>
                </div>="feedback">Feedback ou Avaliação</option>
                    </select>
                  </div>
                  <div className="Sua mensagem</label>
                    <textarea rows={4} value={ideaForm.text} onChange={e
              </Card>
              <Card className="border-t-4 border-blue-500 rounded => setIdeaForm({...ideaForm, text: e.target.value})} className="p-3 border border-flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray--2xl h-full">
                <h2 className="text-lg font-bold text-gray-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-700 dark:text-gray-300">Sua mensagem</label>
                    <textarea rows800 dark:text-white flex items-center gap-2 mb-4"><Send /> Caixa de Idegray-800 text-gray-900 dark:text-white focus:outline-none focus:={4} value={ideaForm.text} onChange={e => setIdeaForm({...ideaForm, text: eias e Feedbacks</h2>
                <div className="flex flex-col gap-4">
                  <Input labelring-2 focus:ring-brand focus:border-transparent transition-all resize-none" placeholder="Conte-.target.value})} className="p-3 border border-gray-300 dark:border-gray-="Seu Nome (ou apelido)" value={ideaForm.name} onChange={e => setIdeaForm({...nos suas ideias ou feedbacks..." />
                  </div>
                  {ideaForm.type === 'feedback' && (
600 rounded-xl bg-white dark:bg-gray-800 text-gray-90                    <label className="flex items-center gap-2 text-sm text-gray-600 dark:ideaForm, name: e.target.value})} />
                  <div className="flex flex-col gap-0 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand focus:border1">
                    <label className="text-sm font-medium text-gray-700 dark:texttext-gray-400 cursor-pointer pt-2">
                      <input type="checkbox" checked={-transparent transition-all resize-none" placeholder="Conte-nos suas ideias ou feedbacks..." />
                  </div>
ideaForm.canPublish} onChange={e => setIdeaForm({...ideaForm, canPublish: e.target.-gray-300">O que você quer enviar?</label>
                    <select className="p-3                  {ideaForm.type === 'feedback' && (
                    <label className="flex items-center gap-checked})} className="w-4 h-4 text-brand rounded focus:ring-brand cursor-pointer" /> border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer pt:bg-gray-800 text-gray-900 dark:text-white focus:outline- Vocês podem publicar esse feedback?
                    </label>
                  )}
                  <button type="button" onClick={(-2">
                      <input type="checkbox" checked={ideaForm.canPublish} onChange={e => setnone focus:ring-2 focus:ring-brand focus:border-transparent transition-all cursor-pointer" valuee) => { e.preventDefault(); e.stopPropagation(); handleIdeaSubmit(e); }} disabled={isSubmittingIdeaForm({...ideaForm, canPublish: e.target.checked})} className="w-4 h-4 text={ideaForm.type} onChange={e => setIdeaForm({...ideaForm, type: e.target.valueIdea} className="relative z-50 mt-2 h-14 text-lg bg-brand hover:-brand rounded focus:ring-brand cursor-pointer" /> Vocês podem publicar esse feedback?
                    </label>})}>
                      <option value="sabor">Nova ideia de Sabor</option>
                      <option valuebg-brand-dark active:bg-brand-dark text-yellow-950 hover:text-white
                  )}
                  <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation rounded-xl font-black flex items-center justify-center transition-all shadow-lg cursor-pointer w-(); handleIdeaSubmit(e); }} disabled={isSubmittingIdea} className="relative z-50 mt-2 h-14 text-full" style={{ WebkitTapHighlightColor: 'transparent' }}>
                    {isSubmittingIdea ? 'En="produto">Nova ideia de Produto</option>
                      <option value="feedback">Feedback ou Avaliação</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-lg bg-brand hover:bg-brand-dark active:bg-brand-dark text-yellow-95viando...' : 'Enviar para a Cozinha'}
                  </button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      <CartDrawer isOpen={isCartOpen300">Sua mensagem</label>
                    <textarea rows={4} value={ideaForm.text0 hover:text-white rounded-xl font-black flex items-center justify-center transition-all shadow-} onClose={() => setIsCartOpen(false)} storePhone="11952210115" />
    </div>
  );
};
