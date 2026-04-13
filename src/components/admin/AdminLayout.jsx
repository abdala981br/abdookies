import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Store, 
  Package, 
  Users, 
  LogOut,
  ShoppingBag,
  Lightbulb
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const AdminLayout = ({ children }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/operations', label: 'Operação & PDV', icon: ShoppingBag },
    { path: '/admin/catalog', label: 'Catálogo & Loja', icon: Store },
    { path: '/admin/inventory', label: 'Estoque & Produção', icon: Package },
    { path: '/admin/customers', label: 'Clientes & Rede', icon: Users },
    { path: '/admin/ideas', label: 'Ideias & Feedbacks', icon: Lightbulb },
  ];

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 overflow-hidden">
      
      {/* Sidebar Lateral (Desktop) */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-black text-brand-dark dark:text-brand">Abdookies PRO</h2>
          <p className="text-xs text-gray-500 truncate mt-1">{user?.email}</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              className={({ isActive }) => 
                `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors font-medium ${
                  isActive 
                    ? 'bg-brand/10 text-brand-dark dark:text-brand' 
                    : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/50'
                }`
              }
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 w-full text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-medium"
          >
            <LogOut size={20} />
            Sair do Sistema
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal (Onde as páginas vão renderizar) */}
      <main className="flex-1 flex flex-col overflow-hidden h-full">
        {/* Header Mobile (simples) */}
        <header className="md:hidden bg-white dark:bg-gray-800 p-4 flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-black text-brand-dark dark:text-brand">Abdookies PRO</h2>
          <button onClick={handleLogout} className="text-red-500"><LogOut size={24}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto pb-20 md:pb-0">
            {children}
          </div>
        </div>

        {/* Menu Inferior Mobile (Bottom Navigation) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex justify-around p-3 z-50">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              className={({ isActive }) => 
                `flex flex-col items-center gap-1 p-2 rounded-lg ${
                  isActive ? 'text-brand-dark dark:text-brand' : 'text-gray-500 dark:text-gray-400'
                }`
              }
            >
              <item.icon size={24} />
              <span className="text-[10px] font-medium">{item.label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </main>

    </div>
  );
};
