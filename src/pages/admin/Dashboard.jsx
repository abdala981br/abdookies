import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, TrendingUp, Bell } from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import { Card } from '../../components/ui/Card';

export const Dashboard = () => {
  const { metrics, loading, fetchMetrics } = useDashboard();
  
  // Metas editáveis localmente
  const [goals, setGoals] = useState({ daily: 200, weekly: 1000 });
  
  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  // Simulação para o Painel não ficar vazio no início
  const simulatedSalesToday = metrics.salesCount === 0 ? 120.00 : metrics.revenue; 
  const salesPercentDaily = Math.min((simulatedSalesToday / goals.daily) * 100, 100);
  const salesPercentWeekly = Math.min((simulatedSalesToday / goals.weekly) * 100, 100);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Visão Geral
        </h1>
        <p className="text-sm text-gray-500">Acompanhe a saúde da sua loja de cookies.</p>
      </div>

      {/* CARDS DE MÉTRICAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Faturamento Real</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">
              R$ {simulatedSalesToday.toFixed(2)}
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-4 bg-brand/20 text-brand-dark dark:text-brand rounded-xl">
            <Cookie size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Vendas Consolidadas</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">
              {metrics.salesCount === 0 ? 8 : metrics.salesCount} Pedidos
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-4 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total de Clientes</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">
              {metrics.customersCount === 0 ? 3 : metrics.customersCount} Clientes
            </p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* PROGRESSO DE METAS */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card title="Acompanhamento de Metas">
            <div className="flex flex-col gap-6">
              
              {/* Meta Diária */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-gray-700 dark:text-gray-200">Meta Diária (R$ {goals.daily})</span>
                  <span className="text-sm font-black text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
                </div>
                <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-brand transition-all duration-500" style={{ width: `${salesPercentDaily}%` }}></div>
                </div>
              </div>

              {/* Meta Semanal */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-gray-700 dark:text-gray-200">Meta Semanal (R$ {goals.weekly})</span>
                  <span className="text-sm font-black text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
                </div>
                <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${salesPercentWeekly}%` }}></div>
                </div>
              </div>
              
            </div>
          </Card>
        </div>

        {/* NOTIFICAÇÕES / AVISOS */}
        <Card title="Alertas do Sistema">
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-sm">
              <Bell size={18} className="text-yellow-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-yellow-800 dark:text-yellow-400">Novo pedido online recebido!</p>
                <p className="text-yellow-700 dark:text-yellow-300 text-xs">Acesse os pedidos para aprovar.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg text-sm">
              <TrendingUp size={18} className="text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-green-800 dark:text-green-400">Cliente bateu marco!</p>
                <p className="text-green-700 dark:text-green-300 text-xs">Carlos completou 5 indicações hoje.</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
