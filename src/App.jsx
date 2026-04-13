import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog';
import { Inventory } from './pages/admin/Inventory';
import { Customers } from './pages/admin/Customers';
import { Dashboard } from './pages/admin/Dashboard';
import { Operations } from './pages/admin/Operations';
import { Ideas } from './pages/admin/Ideas';


window.addEventListener('unhandledrejection', (event) => {
  if (event.reason?.message?.includes('Could not establish connection')) {
    event.preventDefault();
  }
});

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ROTAS PÚBLICAS */}
        <Route path="/" element={<Storefront />} />
        <Route path="/login" element={<Login />} />
        <Route path="/operations" element={<Operations />} />

        {/* ROTAS PRIVADAS (Com as chaves certas no element={}) */}
        <Route 
          path="/admin/*" 
          element={
            <ProtectedRoute>
              <AdminLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/catalog" element={<Catalog />} />
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/ideas" element={<Ideas />} />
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
