import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowLeft } from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const LandingPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
        const q = query(collection(db, `admins/${adminUid}/banners`), where("slug", "==", slug));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          setContent(snapshot.docs[0].data());
        }
      } catch (error) {} 
      finally { setLoading(false); }
    };
    fetchPage();
  }, [slug]);

  if (loading) return <div className="min-h-screen flex items-center justify-center animate-pulse text-brand font-black text-2xl">Carregando surpresas...</div>;
  if (!content) return <div className="min-h-screen flex flex-col items-center justify-center text-center p-4"><p className="text-4xl mb-4">🕵️‍♂️</p><h1 className="text-2xl font-black mb-2">Evento não encontrado</h1><p className="text-gray-500 mb-6">Acho que os cookies dessa página já foram devorados.</p><button onClick={() => navigate('/')} className="bg-brand text-yellow-950 px-6 py-2 rounded-lg font-bold">Voltar para a loja</button></div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      
      {/* HEADER ESPECÍFICO DE LANDING PAGE */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-500 hover:text-brand transition-colors font-bold text-sm">
            <ArrowLeft size={20} /> Voltar
          </button>
          <button onClick={() => navigate('/')} className="bg-brand hover:bg-brand-dark text-yellow-950 font-black px-4 py-2 rounded-full flex items-center gap-2 transition-transform hover:scale-105 shadow-md">
            <ShoppingBag size={18} /> Ver Loja
          </button>
        </div>
      </header>

      {/* O CÓDIGO INJETADO BRUTAMENTE PELO ADMIN AQUI! */}
      <main className="w-full">
        <div 
          className="w-full"
          dangerouslySetInnerHTML={{ __html: content.landingPageCode }}
        />
      </main>

    </div>
  );
};
