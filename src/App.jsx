import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

// Páginas Públicas
import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';

// Layout e Páginas Privadas (Admin)
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog'; // <-- IMPORTAMOS A TELA REAL AQUI

// Placeholders restantes (Próximos Passos)
const Dashboard = () => <div className="text-2xl font-bold">📊 Visão Geral (Próximo Passo)</div>;
const Inventory = () => <div className="text-2xl font-bold">📦 Estoque e Simulador (Próximo Passo)</div>;
const Customers = () => <div className="text-2xl font-bold">👥 Gestão de Clientes e MLM (Próximo Passo)</div>;

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Storefront />} />
        <Route path="/login" element={<Login />} />

        <Route 
          path="/admin/*" 
          element={
            <ProtectedRoute>
              <AdminLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/inventory" element={<Inventory />} />
                  
                  {/* SUBSTITUÍMOS O PLACEHOLDER PELO COMPONENTE REAL */}
                  <Route path="/catalog" element={<Catalog />} /> 
                  
                  <Route path="/customers" element={<Customers />} />
                </Routes>
              </AdminLayout>
            </ProtectedRoute>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
