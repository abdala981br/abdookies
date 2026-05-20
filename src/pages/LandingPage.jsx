import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowLeft, AlertTriangle } from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useCartStore } from '../hooks/useCartStore';
import { useStorefront } from '../hooks/useStorefront';
import { CartDrawer } from '../components/storefront/CartDrawer';

export const LandingPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { products } = useStorefront();
  const { addItem, items } = useCartStore();
  
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false); // NOVO
  
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
        const q = query(collection(db, `admins/${adminUid}/banners`), where("slug", "==", slug));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) setContent(snapshot.docs[0].data());
      } catch (err) { setError("Erro ao conectar."); } 
      finally { setLoading(false); }
    };
    if (slug) fetchPage();
  }, [slug]);

  // A MAGIA DO EVENT BUBBLING: Escuta cliques dentro da página HTML gerada pelo Admin
  useEffect(() => {
    const handleClick = (e) => {
      const target = e.target.closest('[data-buy-btn]'); // Pega o botão especial de comprar
      if (target) {
        const productId = target.getAttribute('data-buy-btn');
        if (products.length > 0) {
          const prod = products.find(p => p.id === productId);
          if (prod) {
            addItem(prod); // Bota na sacola!
            setIsCartOpen(true); // Abre a gaveta na hora!
          } else {
            alert("Oops, não achamos esse produto no cardápio.");
          }
        }
      }
    };
    
    // Adiciona o espião na tela
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [products, addItem]);


  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="animate-pulse flex flex-col items-center gap-4">
        <ShoppingBag size={48} className="text-brand" />
        <h2 className="text-brand-dark font-black text-2xl">Preparando surpresas...</h2>
      </div>
    </div>
  );

  if (error || !content) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-3xl border border-red-200 dark:border-red-800 text-center max-w-md w-full">
         <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
         <h2 className="text-red-700 dark:text-red-400 font-bold mb-2 text-xl">Ops! A fornada queimou.</h2>
         <p className="text-sm text-red-600 dark:text-red-300 mb-6">O evento que você procura não foi encontrado.</p>
         <button onClick={() => navigate('/')} className="bg-red-600 hover:bg-red-700 text-white w-full h-12 rounded-xl font-bold shadow-lg">Voltar para a loja</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col relative">
      
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 shadow-sm shrink-0">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-brand-dark dark:hover:text-brand transition-colors font-bold text-sm">
            <ArrowLeft size={20} /> Voltar
          </button>
          
          <button onClick={() => setIsCartOpen(true)} className="relative bg-brand hover:bg-brand-dark text-yellow-950 font-black px-5 py-2 rounded-full flex items-center gap-2 transition-transform hover:scale-105 shadow-md text-sm">
            <ShoppingBag size={16} /> Ver Sacola
            {totalItems > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-lg">{totalItems}</span>}
          </button>
        </div>
      </header>

      <main className="w-full flex-1 flex flex-col relative">
        {content.landingPageCode ? (
          <div className="w-full h-full flex-1 flex flex-col" dangerouslySetInnerHTML={{ __html: content.landingPageCode }} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20 px-4">
            <h2 className="text-3xl font-black text-brand-dark dark:text-brand mb-2">{content.title}</h2>
            <p className="text-gray-500 mb-8 max-w-sm">Esta campanha é apenas um banner e não possui página estendida.</p>
            <button onClick={() => navigate('/')} className="bg-brand text-yellow-950 px-8 py-3 rounded-xl font-bold shadow-lg hover:scale-105 transition-transform">Ir para o Cardápio</button>
          </div>
        )}
      </main>

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} storePhone="11952210115" />
    </div>
  );
};
