import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom'; // VOLTOU PRO BROWSER ROUTER OFICIAL
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary'; 

import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog';
import { Inventory } from './pages/admin/Inventory';
import { Customers } from './pages/admin/Customers';
import { Dashboard } from './pages/admin/Dashboard';
import { Operations } from './pages/admin/Operations';
import { Ideas } from './pages/admin/Ideas';
import { Marketing } from './pages/admin/Marketing';
import { Terms } from './pages/Terms';
import { LandingPage } from './pages/LandingPage';

const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem('abdookies_accepted');
    if (!accepted) setIsVisible(true);
  }, []);

  const handleAccept = () => {
    localStorage.setItem('abdookies_accepted', 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] bg-gray-900 text-white p-4 shadow-2xl border-t-4 border-brand">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="text-sm">
          <p className="font-black text-brand mb-1">🍪 Opa, nós usamos dois tipos de cookies aqui!</p>
          <p className="text-gray-300">
            Os primeiros são os nossos maravilhosos cookies de comer. Os segundos são arquivos de dados que salvamos no seu navegador para fazer a lojinha funcionar direito.
            <br />
            ⚠️ <strong>Aviso:</strong> A nossa loja está em <strong>Fase BETA</strong>! Pode haver algumas formiguinhas (bugs) pelo caminho. 
            Ao continuar, você aceita nossos <a href="/termos" target="_blank" className="text-brand underline font-bold">Termos de Uso</a>.
          </p>
        </div>
        <button onClick={handleAccept} className="bg-brand hover:bg-brand-dark text-yellow-950 font-black px-6 py-3 rounded-xl shrink-0 w-full md:w-auto transition-transform hover:scale-105">
          Aceitar os dois Cookies!
        </button>
      </div>
    </div>
  );
};

function App() {
  return (
    <ErrorBoundary>
      {/* O BROWSER ROUTER FAZ OS LINKS NORMAIS FUNCIONAREM PERFEITAMENTE! */}
      <BrowserRouter>
        <Routes>
          {/* ROTAS PÚBLICAS */}
          <Route path="/" element={<Storefront />} />
          <Route path="/login" element={<Login />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="/evento/:slug" element={<LandingPage />} />

          {/* ROTAS PRIVADAS (ADMIN) */}
          <Route 
            path="/admin/*" 
            element={
              <ProtectedRoute>
                <AdminLayout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="operations" element={<Operations />} />
                    <Route path="inventory" element={<Inventory />} />
                    <Route path="catalog" element={<Catalog />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="ideas" element={<Ideas />} />
                    <Route path="marketing" element={<Marketing />} />
                  </Routes>
                </AdminLayout>
              </ProtectedRoute>
            } 
          />
        </Routes>
        <CookieBanner />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
