import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Storefront } from './pages/Storefront'; // <-- IMPORTAMOS AQUI

// Placeholder do Login
const Login = () => <div className="p-10 text-center text-2xl font-bold">🔒 Tela de Login (Em construção)</div>;

// Placeholders do Admin (Fase 5)
const AdminLayout = ({ children }) => <div className="flex bg-gray-100 min-h-screen"><aside className="w-64 bg-white shadow-md p-4">Menu Admin</aside><main className="flex-1 p-8">{children}</main></div>;
const Dashboard = () => <div>📊 Dashboard / Métricas</div>;
const Inventory = () => <div>📦 Estoque e Simulador</div>;
const Catalog = () => <div>🍪 Catálogo de Produtos</div>;
const Customers = () => <div>👥 Gestão de Clientes e MLM</div>;

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ROTAS PÚBLICAS (Cliente Final) */}
        <Route path="/" element={<Storefront />} />
        <Route path="/login" element={<Login />} />

        {/* ROTAS PRIVADAS (Painel Admin) */}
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


