import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowLeft, AlertTriangle } from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const LandingPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        console.log("Buscando evento com o slug:", slug);
        const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
        const q = query(collection(db, `admins/${adminUid}/banners`), where("slug", "==", slug));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          setContent(snapshot.docs[0].data());
        } else {
          console.warn("Evento não encontrado no banco de dados.");
        }
      } catch (err) { 
        console.error("Erro de conexão:", err);
        setError("Erro ao conectar com o banco de dados.");
      } 
      finally { 
        setLoading(false); 
      }
    };
    
    if (slug) fetchPage();
  }, [slug]);

  // TELA DE CARREGAMENTO (Com animação)
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="animate-pulse flex flex-col items-center gap-4">
        <ShoppingBag size={48} className="text-brand" />
        <h2 className="text-brand-dark font-black text-2xl">Preparando surpresas...</h2>
      </div>
    </div>
  );

  // TELA DE ERRO SE O FIREBASE FALHAR
  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-3xl border border-red-200 dark:border-red-800 text-center max-w-md w-full">
         <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
         <h2 className="text-red-700 dark:text-red-400 font-bold mb-2 text-xl">Ops! Falha na conexão</h2>
         <p className="text-sm text-red-600 dark:text-red-300 mb-6">{error}</p>
         <button onClick={() => navigate('/')} className="bg-red-600 hover:bg-red-700 text-white w-full h-12 rounded-xl font-bold shadow-lg transition-transform hover:scale-105">
           Voltar para a loja segura
         </button>
      </div>
    </div>
  );

  // TELA SE O SLUG ESTIVER ERRADO (Ex: evento não existe)
  if (!content) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-center p-4">
      <p className="text-6xl mb-4">🕵️‍♂️</p>
      <h1 className="text-3xl font-black text-gray-800 dark:text-white mb-2">Evento não encontrado</h1>
      <p className="text-gray-500 mb-8 max-w-sm">Acho que os cookies dessa página já foram devorados ou o link expirou.</p>
      <button onClick={() => navigate('/')} className="bg-brand text-yellow-950 px-8 py-4 rounded-2xl font-black shadow-xl hover:scale-105 transition-transform">
        Voltar para a vitrine
      </button>
    </div>
  );

  // TELA DE SUCESSO!
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      
      {/* HEADER FIXO DE NAVEGAÇÃO DA LANDING PAGE */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 shadow-sm shrink-0">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-brand-dark dark:hover:text-brand transition-colors font-bold text-sm">
            <ArrowLeft size={20} /> Voltar
          </button>
          <button onClick={() => navigate('/')} className="bg-brand hover:bg-brand-dark text-yellow-950 font-black px-5 py-2 rounded-full flex items-center gap-2 transition-transform hover:scale-105 shadow-md text-sm">
            <ShoppingBag size={16} /> Fazer Pedido
          </button>
        </div>
      </header>

      {/* RENDERIZA O CÓDIGO INJETADO DO ADMIN OU UMA MENSAGEM PADRÃO */}
      <main className="w-full flex-1 flex flex-col">
        {content.landingPageCode ? (
          <div className="w-full h-full flex-1" dangerouslySetInnerHTML={{ __html: content.landingPageCode }} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20 px-4">
            <h2 className="text-3xl font-black text-brand-dark dark:text-brand mb-2">{content.title}</h2>
            <p className="text-gray-500 mb-8 max-w-sm">Esta campanha é apenas um banner e não possui uma página estendida.</p>
            <button onClick={() => navigate('/')} className="bg-brand text-yellow-950 px-8 py-3 rounded-xl font-bold shadow-lg hover:scale-105 transition-transform">
              Ir para o Cardápio
            </button>
          </div>
        )}
      </main>

    </div>
  );
};
