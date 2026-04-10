import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog';
import { Inventory } from './pages/admin/Inventory';
import { Customers } from './pages/admin/Customers'; // <-- IMPORTAMOS AQUI

// Resta SÓ O DASHBOARD PRINCIPAL!
const Dashboard = () => <div className="text-2xl font-bold">📊 Visão Geral (Próximo e Último Passo)</div>;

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
                  <Route path="/catalog" element={<Catalog />} />
                  
                  {/* SUBSTITUÍMOS O CUSTOMERS AQUI */}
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
