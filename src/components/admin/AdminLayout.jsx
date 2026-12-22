import React from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Store, Package, Users, LogOut, ShoppingBag, Lightbulb, Moon, Sun, ExternalLink, Megaphone } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export const AdminLayout = ({ children }) => {
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/admin', label: 'Visão Geral (BI)', icon: LayoutDashboard },
    { path: '/admin/operations', label: 'Operação & PDV', icon: ShoppingBag },
    { path: '/admin/catalog', label: 'Catálogo & Loja', icon: Store },
    { path: '/admin/inventory', label: 'Estoque & PCP', icon: Package },
    { path: '/admin/customers', label: 'Clientes & Rede', icon: Users },
    { path: '/admin/ideas', label: 'Ideias & Feedbacks', icon: Lightbulb },
    { path: '/admin/marketing', label: 'Marketing', icon: Megaphone },
  ];

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden transition-colors duration-300">
      
      {/* Sidebar Lateral (Desktop) */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden md:flex z-50">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="Abdookies" className="h-6 w-auto" />
              <span className="text-[10px] font-black uppercase tracking-wider bg-brand text-brand-dark px-1.5 py-0.5 rounded">PRO</span>
            </div>
            <p className="text-xs text-gray-500 truncate mt-1">{user?.email}</p>
          </div>
          <button onClick={toggleTheme} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 hover:text-brand transition-colors">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/admin'}
              className={({ isActive }) => 
                `flex items-center gap-3 px-3 py-3 rounded-lg transition-colors font-medium text-sm ${
                  isActive ? 'bg-brand/10 text-brand-dark dark:text-brand' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/50'
                }`
              }
            >
              <item.icon size={20} /> {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-2">
          <Link to="/" target="_blank" className="flex items-center justify-center gap-2 px-3 py-2 w-full text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 rounded-lg transition-colors font-bold text-sm">
            <ExternalLink size={18} /> Ir para a Loja
          </Link>
          <button onClick={handleLogout} className="flex items-center justify-center gap-2 px-3 py-2 w-full text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-bold text-sm">
            <LogOut size={18} /> Sair do Sistema
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 flex flex-col overflow-hidden h-full relative">
        {/* Header Mobile (simples) */}
        <header className="md:hidden bg-white dark:bg-gray-800 p-4 flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="Abdookies" className="h-6 w-auto" />
            <span className="text-[10px] font-black uppercase tracking-wider bg-brand text-brand-dark px-1.5 py-0.5 rounded">PRO</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={toggleTheme} className="text-gray-500">{theme === 'dark' ? <Sun size={20}/> : <Moon size={20}/>}</button>
            <button onClick={handleLogout} className="text-red-500"><LogOut size={24}/></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto pb-20 md:pb-0">
            {children}
          </div>
        </div>

        {/* Menu Inferior Mobile (Bottom Navigation) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex justify-around p-2 z-50 pb-safe">
          {navItems.slice(0, 5).map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/admin'}
              className={({ isActive }) => `flex flex-col items-center gap-1 p-2 rounded-lg ${isActive ? 'text-brand-dark dark:text-brand' : 'text-gray-500 dark:text-gray-400'}`}
            >
              <item.icon size={22} />
              <span className="text-[9px] font-medium truncate max-w-[60px] text-center">{item.label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </main>

    </div>
  );
};
