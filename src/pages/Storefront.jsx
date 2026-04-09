import React, { useEffect, useState } from 'react';
import { ShoppingBag, Lightbulb } from 'lucide-react';
import { useStorefront } from '../hooks/useStorefront';
import { useCartStore } from '../hooks/useCartStore';
import { ProductCard } from '../components/storefront/ProductCard';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { Button } from '../components/ui/Button';

export const Storefront = () => {
  const { products, loading, fetchActiveProducts } = useStorefront();
  const { items } = useCartStore();
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Simulando as configurações vindas do banco (Faremos isso dinâmico na Fase 5)
  const storeSettings = {
    isOpen: true,
    closedMessage: "Voltamos na terça-feira! As fornadas estão descansando.",
    whatsappNumber: "11999999999" // Coloque o número real aqui
  };

  useEffect(() => {
    fetchActiveProducts();
  }, [fetchActiveProducts]);

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      
      {/* Navbar Fixa no Topo */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-2xl font-black text-brand-dark dark:text-brand">Abdookies.</h1>
          
          <button 
            onClick={() => setIsCartOpen(true)}
            className="relative p-2 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-gray-200 transition"
          >
            <ShoppingBag size={24} />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        
        {/* Banner Indique e Ganhe */}
        <div className="bg-brand-light dark:bg-brand-dark/20 text-yellow-900 dark:text-brand-light p-4 rounded-xl mb-8 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-lg">Indique e Ganhe! 🎁</h2>
            <p className="text-sm opacity-80">Indique amigos e ganhe cookies na próxima compra.</p>
          </div>
          <Lightbulb size={32} className="opacity-50" />
        </div>

        {/* Validação: Loja Aberta ou Fechada */}
        {!storeSettings.isOpen ? (
          <div className="text-center py-20">
            <h2 className="text-3xl font-bold mb-4">Loja Fechada 😴</h2>
            <p className="text-gray-500">{storeSettings.closedMessage}</p>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">Nosso Catálogo</h2>
            
            {loading ? (
              <p className="text-center text-gray-500 py-10">Carregando fornada...</p>
            ) : products.length === 0 ? (
              <p className="text-center text-gray-500 py-10">Nenhum produto disponível no momento.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Chamada do Carrinho */}
      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        storePhone={storeSettings.whatsappNumber}
      />
    </div>
  );
};
