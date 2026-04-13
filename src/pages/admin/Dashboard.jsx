import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, Check, Edit2 } from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import { Card } from '../../components/ui/Card';

export const Dashboard = () => {
  const { metrics, fetchMetrics } = useDashboard();
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });

  useEffect(() => { fetchMetrics(); }, [fetchMetrics]);

  const handleSaveGoals = () => {
    localStorage.setItem('abdookies_goals', JSON.stringify(goals));
    setIsEditingGoals(false);
  };

  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100) || 0;
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100) || 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Visão Geral (BI)
        </h1>
        <p className="text-sm text-gray-500">Métricas em tempo real da sua loja.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-green-100 text-green-600 rounded-xl"><DollarSign size={24} /></div>
          <div><p className="text-sm text-gray-500">Faturamento Real</p><p className="text-2xl font-black text-gray-800 dark:text-white">R$ {metrics.revenue.toFixed(2)}</p></div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-brand/20 text-brand-dark rounded-xl"><Cookie size={24} /></div>
          <div><p className="text-sm text-gray-500">Vendas Consolidadas</p><p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.salesCount} Pedidos</p></div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-blue-100 text-blue-600 rounded-xl"><Users size={24} /></div>
          <div><p className="text-sm text-gray-500">Total de Clientes</p><p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.customersCount} Clientes</p></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card>
           <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white">Acompanhamento de Metas</h3>
            {isEditingGoals ? (
              <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"><Check size={16} /> Salvar</button>
            ) : (
              <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand"><Edit2 size={16} /> Editar</button>
            )}
          </div>
          <div className="mb-4">
             <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
               <span>Meta Diária {isEditingGoals ? <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800" value={goals.daily} onChange={e=>setGoals({...goals, daily: e.target.value})}/> : `(R$ ${goals.daily})`}</span>
               <span className="text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
             </div>
             <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-brand transition-all" style={{width:`${salesPercentDaily}%`}}></div></div>
          </div>
          <div>
             <div className="flex justify-between text-sm font-bold mb-1 text-gray-800 dark:text-gray-200">
               <span>Meta Semanal {isEditingGoals ? <input type="number" className="border border-gray-300 dark:border-gray-600 rounded ml-2 w-20 px-1 font-normal text-gray-900 dark:text-white bg-white dark:bg-gray-800" value={goals.weekly} onChange={e=>setGoals({...goals, weekly: e.target.value})}/> : `(R$ ${goals.weekly})`}</span>
               <span className="text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
             </div>
             <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full"><div className="h-full bg-blue-500 transition-all" style={{width:`${salesPercentWeekly}%`}}></div></div>
          </div>
        </Card>
      </div>
    </div>
  );
};
