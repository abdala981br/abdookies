import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

import { Storefront } from './pages/Storefront';
import { Login } from './pages/Login';
import { AdminLayout } from './components/admin/AdminLayout';
import { Catalog } from './pages/admin/Catalog';
import { Inventory } from './pages/admin/Inventory';
import { Customers } from './pages/admin/Customers';
import { Dashboard } from './pages/admin/Dashboard'; // <-- IMPORTAMOS O DASHBOARD REAL

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Storefront />} />
        <Route path="/login" element={<Login />} />

        <Route 
          path="/admin/*" 
          element(
            <ProtectedRoute>
              <AdminLayout>
                <Routes>
                  {/* SUBSTITUÍMOS O ÚLTIMO PLACEHOLDER AQUI */}
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/catalog" element={<Catalog />} />
                  <Route path="/customers" element={<Customers />} />
                </Routes>
              </AdminLayout>
            </ProtectedRoute>
          ) 
        } 
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
