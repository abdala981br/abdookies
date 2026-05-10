import React, { useEffect, useState } from 'react';
import { Users, UserPlus, GitMerge, Trash2, Network, ArrowDownAZ, ArrowUpAZ, Activity, ShoppingCart, DollarSign, Cookie, Award } from 'lucide-react';
import { useCustomers } from '../../hooks/useCustomers';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

const NetworkTree = ({ customerName, customers, level = 0 }) => {
  const children = customers.filter(c => c.referredBy === customerName);
  if (children.length === 0) return null;
  return (
    <div className={`ml-6 mt-2 border-l-2 border-gray-200 dark:border-gray-700 pl-4 relative`}>
      {children.map(child => (
        <div key={child.id} className="mb-2">
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 bg-gray-200 dark:bg-gray-700 absolute -left-[2px]"></span>
            <div className="bg-brand/10 text-brand-dark dark:bg-brand/20 dark:text-brand px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-2">
              <Users size={14}/> {child.name || 'Anônimo'} <span className="font-normal text-xs text-gray-500">({child.purchases || 0} compras)</span>
            </div>
          </div>
          <NetworkTree customerName={child.name} customers={customers} level={level + 1} />
        </div>
      ))}
    </div>
  );
};

export const Customers = () => {
  const { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer } = useCustomers();
  
  const [activeTab, setActiveTab] = useState('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', referredBy: '' });
  const [sortType, setSortType] = useState('name_asc');

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleOpenModal = (customer = null) => {
    if (customer) { setFormData({ name: customer.name || '', phone: customer.phone || '', referredBy: customer.referredBy || '' }); setEditingCustomer(customer); } 
    else { setFormData({ name: '', phone: '', referredBy: '' }); setEditingCustomer(null); }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingCustomer) await updateOrMergeCustomer(editingCustomer.id, formData);
    else await addCustomer(formData);
    setIsModalOpen(false);
  };

  const getReferralsCount = (name) => {
    if(!name) return 0;
    return customers.filter(c => c.referredBy === name).length;
  };

  const getTopCookie = (favCookies) => {
    if (!favCookies || Object.keys(favCookies).length === 0) return '-';
    return Object.keys(favCookies).reduce((a, b) => favCookies[a] > favCookies[b] ? a : b);
  };

  const sortedCustomers = [...customers].sort((a, b) => {
    const nameA = a.name || '';
    const nameB = b.name || '';
    if (sortType === 'name_asc') return nameA.localeCompare(nameB);
    if (sortType === 'name_desc') return nameB.localeCompare(nameA);
    if (sortType === 'purchases_desc') return (b.purchases || 0) - (a.purchases || 0);
    if (sortType === 'spent_desc') return (b.totalSpent || 0) - (a.totalSpent || 0);
    if (sortType === 'referrals_desc') return getReferralsCount(nameB) - getReferralsCount(nameA);
    return 0;
  });

  const rootCustomers = sortedCustomers.filter(c => !c.referredBy || c.referredBy.trim() === '');

  return (
    <div className="flex flex-col gap-6">
      <datalist id="customerNamesList">{customers.map(c => <option key={c.id} value={c.name} />)}</datalist>

      <div className="flex justify-between items-center">
        <div><h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Users /> Clientes & Rede MLM</h1></div>
        <Button onClick={() => handleOpenModal()}><UserPlus size={20} className="mr-1 hidden sm:block"/> Novo Cliente</Button>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto pb-1">
        <button onClick={() => setActiveTab('list')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'list' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Users size={18} className="inline mr-2"/> Lista Completa</button>
        <button onClick={() => setActiveTab('tree')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'tree' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Network size={18} className="inline mr-2"/> Diagrama de Rede</button>
      </div>

      {loading ? <p className="text-gray-500 animate-pulse">Carregando carteira de clientes...</p> : activeTab === 'list' ? (
        <div className="flex flex-col gap-4">
          
          <div className="flex flex-wrap items-center gap-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
            <span className="text-sm font-bold text-gray-600 dark:text-gray-400 mr-2">Organizar lista por:</span>
            <button onClick={() => setSortType('name_asc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'name_asc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><ArrowDownAZ size={16}/> A-Z</button>
            <button onClick={() => setSortType('purchases_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'purchases_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><ShoppingCart size={16}/> + Compras</button>
            <button onClick={() => setSortType('spent_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'spent_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><DollarSign size={16}/> LTV (R$ Gasto)</button>
            <button onClick={() => setSortType('referrals_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'referrals_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><Activity size={16}/> + Indicações</button>
          </div>

          <Card className="p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider">
                    <th className="p-4 font-bold">Cliente</th>
                    <th className="p-4 font-bold">Contato / Indicação</th>
                    <th className="p-4 font-bold">Compras</th>
                    <th className="p-4 font-bold">LTV (R$)</th>
                    <th className="p-4 font-bold">Indicações</th>
                    <th className="p-4 font-bold">Cookie Favorito</th>
                    <th className="p-4 font-bold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {sortedCustomers.map(c => {
                    const refs = getReferralsCount(c.name);
                    const topCookie = getTopCookie(c.favoriteCookies);
                    return (
                      <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="p-4 font-bold text-gray-800 dark:text-white">{c.name || 'Anônimo'}</td>
                        <td className="p-4 text-xs text-gray-600 dark:text-gray-400">
                          {c.phone ? <span className="block mb-1">{c.phone}</span> : null}
                          {c.referredBy ? <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-2 py-0.5 rounded">Ind. de {c.referredBy}</span> : null}
                        </td>
                        <td className="p-4 font-black">{c.purchases || 0}</td>
                        <td className="p-4 font-bold text-green-600 dark:text-green-500">R$ {(c.totalSpent || 0).toFixed(2)}</td>
                        <td className="p-4">
                          {refs > 0 ? <span className="bg-brand/20 text-brand-dark px-2 py-1 rounded font-bold text-xs flex items-center w-max gap-1"><Award size={12}/> {refs}</span> : <span className="text-gray-400">-</span>}
                        </td>
                        <td className="p-4 text-sm font-bold text-gray-600 dark:text-gray-300">{topCookie}</td>
                        <td className="p-4">
                          <div className="flex gap-2 justify-center">
                            <button onClick={() => handleOpenModal(c)} className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded text-blue-500 hover:bg-blue-100" title="Editar / Fazer Merge"><GitMerge size={16}/></button>
                            <button onClick={() => { if(window.confirm("Excluir cliente? Perderá o histórico.")) deleteCustomer(c.id); }} className="p-1.5 bg-red-50 dark:bg-red-900/20 rounded text-red-500 hover:bg-red-100"><Trash2 size={16}/></button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-8 overflow-x-auto">
          <h2 className="text-lg font-bold mb-6 text-gray-800 dark:text-white">Árvore de Indicações</h2>
          {rootCustomers.map(root => {
            if (getReferralsCount(root.name) === 0) return null; 
            return (
              <div key={root.id} className="mb-8">
                <div className="bg-gray-800 text-white px-4 py-2 rounded-lg font-bold inline-flex items-center gap-2"><Users size={16}/> {root.name || 'Anônimo'} <span className="font-normal text-xs text-gray-400">({root.purchases || 0} compras)</span></div>
                <NetworkTree customerName={root.name} customers={customers} />
              </div>
            );
          })}
        </Card>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Editar Cliente / Corrigir Indicação">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Nome Completo" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <div className="flex flex-col gap-1">
            <Input label="Quem Indicou? (Completar automático)" list="customerNamesList" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} />
            <p className="text-[10px] text-gray-500 italic mt-1">Dica: Ao digitar as primeiras letras, clique no nome da lista para vincular corretamente o brinde!</p>
          </div>
          <Button type="submit" className="mt-4">Salvar Alterações</Button>
        </form>
      </Modal>
    </div>
  );
};
