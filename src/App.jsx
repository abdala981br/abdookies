import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog';
import { Inventory } from './pages/admin/Inventory'; // <-- IMPORTAMOS AQUI

// Restam só 2 placeholders!
const Dashboard = () => <div className="text-2xl font-bold">📊 Visão Geral (Próximo Passo)</div>;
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
                  
                  {/* SUBSTITUÍMOS O INVENTORY AQUI */}
                  <Route path="/inventory" element={<Inventory />} />
                  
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
