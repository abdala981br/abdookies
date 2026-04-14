import React, { useEffect, useState } from 'react';
import { ShoppingBag, LayoutList, MessageSquareHeart, Gift, CalendarClock, Send, Zap } from 'lucide-react';
import { useStorefront } from '../hooks/useStorefront';
import { useCartStore } from '../hooks/useCartStore';
import { useOperations } from '../hooks/useOperations';
import { ProductCard } from '../components/storefront/ProductCard';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

export const Storefront = () => {
  const { products, loading, fetchActiveProducts, submitIdea } = useStorefront();
  const { pendingOrders, fetchPendingOrders } = useOperations();
  const { items } = useCartStore();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [ideaForm, setIdeaForm] = useState({ name: '', type: 'sabor', text: '', canPublish: true });
  const [isSubmittingIdea, setIsSubmittingIdea] = useState(false);

  useEffect(() => { 
    fetchActiveProducts(); 
    fetchPendingOrders(); 
  }, [fetchActiveProducts, fetchPendingOrders]);

  const handleIdeaSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingIdea(true);
    const success = await submitIdea(ideaForm);
    setIsSubmittingIdea(false);
    if (success) {
      alert("Sua mensagem foi enviada com sucesso! Muito obrigado ❤️");
      setIdeaForm({ name: '', type: 'sabor', text: '', canPublish: true });
    }
  };

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  // A MATEMÁTICA DO ESTOQUE LIVRE
  const getReservedCount = (productName) => {
    let count = 0;
    pendingOrders.forEach(order => {
      if(order.items) order.items.forEach(item => { if (item.name === productName) count += item.quantity; });
    });
    return count;
  };
  
  // Pronta Entrega: Apenas quem tem estoque físico sobrando hoje!
  const readyToGo = products.filter(p => {
    const reserved = getReservedCount(p.name);
    const availableStock = (p.stock || 0) - reserved;
    return availableStock > 0;
  });
  
  // Sob Encomenda: TODOS os produtos da loja! (Sempre disponíveis para o futuro)
  const toOrder = products;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.</h1>
          <button onClick={() => setIsCartOpen(true)} className="relative p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200">
            <ShoppingBag size={24} />
            {totalItems > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">{totalItems}</span>}
          </button>
        </div>
        <div className="max-w-5xl mx-auto px-4 flex gap-4 mt-2">
          <button onClick={() => setActiveTab('menu')} className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === 'menu' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-400 dark:text-gray-500'}`}>
            <LayoutList size={18} /> Cardápio
          </button>
          <button onClick={() => setActiveTab('mural')} className={`pb-3 font-bold flex items-center gap-2 transition-colors ${activeTab === 'mural' ? 'text-brand-dark dark:text-brand border-b-2 border-brand-dark dark:border-brand' : 'text-gray-400 dark:text-gray-500'}`}>
            <MessageSquareHeart size={18} /> Mural da Comunidade
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        
        {activeTab === 'menu' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-10">
            {loading ? <p className="text-gray-500">Carregando fornadas...</p> : products.length === 0 ? <p className="text-gray-500">Nenhum cookie disponível no momento.</p> : (
              <>
                {/* SESSÃO 1: PRONTA ENTREGA (SÓ APARECE SE TIVER ESTOQUE) */}
                {readyToGo.length > 0 && (
                  <div className="bg-green-50 dark:bg-green-900/10 p-6 rounded-2xl border border-green-200 dark:border-green-900/30">
                    <h2 className="text-2xl font-black mb-2 text-green-600 dark:text-green-500 flex items-center gap-2">
                      <Zap size={24} /> Pronta Entrega
                    </h2>
                    <p className="text-sm text-green-800/70 dark:text-green-400 mb-6">Poucas unidades disponíveis para hoje! Corra antes que acabe.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Passamos uma flag especial "isReadyToGo" pro Card saber que é o lote de hoje */}
                      {readyToGo.map(p => <ProductCard key={`ready-${p.id}`} product={{...p, isReadyToGo: true}} />)}
                    </div>
                  </div>
                )}

                {/* SESSÃO 2: SOB ENCOMENDA (TODO O CATÁLOGO) */}
                <div>
                  <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white flex items-center gap-2">
                    <CalendarClock size={24} className="text-brand-dark" /> Encomendar (Cardápio Completo)
                  </h2>
                  <p className="text-sm text-gray-500 mb-6">Reserve seus cookies favoritos para a próxima semana.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Aqui não passa a flag, então o Card sabe que é encomenda futura */}
                    {toOrder.map(p => <ProductCard key={`order-${p.id}`} product={p} />)}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ... [MURAL DE COMUNIDADE CONTINUA IGUAL] ... */}
        {activeTab === 'mural' && (
          <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Card className="bg-brand-light/30 border-brand/20 dark:bg-brand-dark/20 dark:border-brand-dark/30">
              <h2 className="text-xl font-black text-brand-dark dark:text-brand-light flex items-center gap-2 mb-4"><Gift /> Como funciona o Indique e Ganhe?</h2>
              <div className="space-y-3 text-gray-800 dark:text-gray-200">
                <p>Nós amamos quando você espalha a palavra sobre os nossos cookies! Por isso, criamos recompensas:</p>
                <ul className="list-disc list-inside space-y-2 ml-2 font-medium">
                  <li><strong>2 Indicações + 1 Compra Sua:</strong> Você ganha 1 Mini Cookie de brinde! 🍪</li>
                  <li><strong>5 Indicações + 1 Compra Sua:</strong> Você ganha 1 Cookie Grande de brinde! 🍪🍪</li>
                </ul>
                <p className="text-sm mt-4 italic text-gray-600 dark:text-gray-400">Basta a pessoa colocar o seu nome no campo "Quem te indicou?" na hora da compra dela.</p>
              </div>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Card className="flex flex-col">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><CalendarClock className="text-brand-dark" /> Eventos & Novidades</h2>
                <div className="bg-brand-light/10 dark:bg-gray-800 p-6 rounded-xl text-center border-2 border-dashed border-brand/30 dark:border-gray-700 flex-1 flex flex-col items-center justify-center">
                  <p className="font-black text-xl text-gray-700 dark:text-gray-300 mb-2">Grandes coisas estão por vir...</p>
                  <p className="text-sm text-gray-500 font-medium leading-relaxed">Em breve teremos atualizações sobre os nossos novos eventos! Fique de olho e prepare-se para mais surpresas doces.</p>
                </div>
              </Card>
              <Card className="border-t-4 border-blue-500">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4"><Send /> Caixa de Ideias e Feedbacks</h2>
                <form onSubmit={handleIdeaSubmit} className="flex flex-col gap-4">
                  <Input required label="Seu Nome (ou apelido)" value={ideaForm.name} onChange={e => setIdeaForm({...ideaForm, name: e.target.value})} />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">O que quer enviar?</label>
                    <select className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-brand" value={ideaForm.type} onChange={e => setIdeaForm({...ideaForm, type: e.target.value})}>
                      <option value="sabor">💡 Nova ideia de Sabor</option>
                      <option value="produto">📦 Nova ideia de Produto</option>
                      <option value="feedback">🗣️ Feedback / Avaliação</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Mensagem</label>
                    <textarea required rows={4} className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-brand" placeholder={ideaForm.type === 'feedback' ? "Conta pra gente o que achou..." : "Eu adoraria um cookie sabor..."} value={ideaForm.text} onChange={e => setIdeaForm({...ideaForm, text: e.target.value})} />
                  </div>
                  {ideaForm.type === 'feedback' && (
                    <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer">
                      <input type="checkbox" checked={ideaForm.canPublish} onChange={e => setIdeaForm({...ideaForm, canPublish: e.target.checked})} className="text-brand rounded w-5 h-5" /> Pode publicar?
                    </label>
                  )}
                  <Button type="submit" disabled={isSubmittingIdea} className="mt-2 h-12 text-lg bg-blue-600 hover:bg-blue-700 text-white">
                    {isSubmittingIdea ? 'Enviando...' : 'Enviar para a Cozinha'}
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        )}
      </main>

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} storePhone="11952210115" />
    </div>
  );
};
