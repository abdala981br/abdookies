import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';

// --- PLACEHOLDERS DAS PÁGINAS (Serão substituídos nas Fases 4 e 5) ---
// Fase 4: Storefront
const StoreFront = () => <div className="p-10 text-center text-2xl font-bold">🛒 Loja Pública (Em construção)</div>;
const Login = () => <div className="p-10 text-center text-2xl font-bold">🔒 Tela de Login (Em construção)</div>;

// Fase 5: Admin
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
        <Route path="/" element={<StoreFront />} />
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
