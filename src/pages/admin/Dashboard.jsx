import React, { useEffect, useState } from 'react';
import { LayoutDashboard, DollarSign, Cookie, Users, Edit2, Check, Zap } from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import { useOperations } from '../../hooks/useOperations'; // NOVO IMPORT
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const Dashboard = () => {
  const { metrics, loading, fetchMetrics } = useDashboard();
  const { registerSale } = useOperations(); // USA O HOOK DE OPERAÇÕES AQUI
  
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [goals, setGoals] = useState(() => {
    const saved = localStorage.getItem('abdookies_goals');
    return saved ? JSON.parse(saved) : { daily: 200, weekly: 1000 };
  });

  // Estado da Venda Rápida
  const today = new Date().toISOString().split('T')[0];
  const [quickSale, setQuickSale] = useState({ date: today, amount: '', description: '' });
  const [isSelling, setIsSelling] = useState(false);
  
  useEffect(() => { fetchMetrics(); }, [fetchMetrics]);

  const handleSaveGoals = () => {
    localStorage.setItem('abdookies_goals', JSON.stringify(goals));
    setIsEditingGoals(false);
  };

  const handleQuickSale = async (e) => {
    e.preventDefault();
    setIsSelling(true);
    await registerSale({
      customerName: "Venda Rápida (Dashboard)",
      items: [{ name: quickSale.description || "Itens Diversos", quantity: 1, price: Number(quickSale.amount) }],
      total: Number(quickSale.amount),
      type: 'quick_sale',
      date: quickSale.date // Permite datas retroativas!
    });
    setQuickSale({ date: today, amount: '', description: '' });
    await fetchMetrics(); // Atualiza os gráficos na hora
    setIsSelling(false);
    alert("Venda rápida lançada com sucesso!");
  };

  // AGORA USAMOS OS VALORES REAIS DO BANCO DE DADOS (SEM DADOS FAKES)
  const salesPercentDaily = Math.min((metrics.revenue / goals.daily) * 100, 100);
  const salesPercentWeekly = Math.min((metrics.revenue / goals.weekly) * 100, 100);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <LayoutDashboard /> Visão Geral
        </h1>
        <p className="text-sm text-gray-500">Acompanhe a saúde real da sua loja.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Faturamento Real</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">R$ {metrics.revenue.toFixed(2)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-brand/20 text-brand-dark dark:text-brand rounded-xl">
            <Cookie size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Vendas Consolidadas</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.salesCount} Pedidos</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="p-4 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500">Total de Clientes</p>
            <p className="text-2xl font-black text-gray-800 dark:text-white">{metrics.customersCount} Clientes</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* METAS */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Acompanhamento de Metas</h3>
              {isEditingGoals ? (
                <button onClick={handleSaveGoals} className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600">
                  <Check size={16} /> Salvar
                </button>
              ) : (
                <button onClick={() => setIsEditingGoals(true)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-brand">
                  <Edit2 size={16} /> Editar Metas
                </button>
              )}
            </div>
            <div className="flex flex-col gap-6">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold">Meta Diária (R$ {goals.daily})</span>
                  <span className="text-sm font-black text-brand-dark">{salesPercentDaily.toFixed(0)}%</span>
                </div>
                <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-brand transition-all" style={{ width: `${salesPercentDaily}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold">Meta Semanal (R$ {goals.weekly})</span>
                  <span className="text-sm font-black text-blue-600">{salesPercentWeekly.toFixed(0)}%</span>
                </div>
                <div className="w-full h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all" style={{ width: `${salesPercentWeekly}%` }}></div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* WIDGET DE VENDA RÁPIDA */}
        <Card className="border-t-4 border-brand">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4">
            <Zap size={20} className="text-brand-dark" /> Lançamento Rápido
          </h3>
          <form onSubmit={handleQuickSale} className="flex flex-col gap-3">
            <Input required type="date" label="Data da Venda" value={quickSale.date} onChange={e => setQuickSale({...quickSale, date: e.target.value})} />
            <Input required type="number" step="0.01" label="Valor Total (R$)" value={quickSale.amount} onChange={e => setQuickSale({...quickSale, amount: e.target.value})} placeholder="Ex: 25.00" />
            <Input required label="Descrição / Produtos" value={quickSale.description} onChange={e => setQuickSale({...quickSale, description: e.target.value})} placeholder="Ex: 2 Cookies Tradicionais" />
            
            <Button type="submit" disabled={isSelling} className="mt-2">
              {isSelling ? 'Lançando...' : 'Lançar Venda'}
            </Button>
          </form>
        </Card>

      </div>
    </div>
  );
};
