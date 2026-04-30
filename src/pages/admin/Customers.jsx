import React, { useEffect, useState } from 'react';
import { Users, UserPlus, GitMerge, Trash2, Award, Network, ArrowDownAZ, ArrowUpAZ, Activity, ShoppingCart } from 'lucide-react';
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

  const sortedCustomers = [...customers].sort((a, b) => {
    const nameA = a.name || '';
    const nameB = b.name || '';
    if (sortType === 'name_asc') return nameA.localeCompare(nameB);
    if (sortType === 'name_desc') return nameB.localeCompare(nameA);
    if (sortType === 'purchases_desc') return (b.purchases || 0) - (a.purchases || 0);
    if (sortType === 'referrals_desc') return getReferralsCount(nameB) - getReferralsCount(nameA);
    return 0;
  });

  const rootCustomers = sortedCustomers.filter(c => !c.referredBy || c.referredBy.trim() === '');

  return (
    <div className="flex flex-col gap-6">
      
      {/* DATALIST PARA O AUTOCOMPLETE DE INDICAÇÕES */}
      <datalist id="customerNamesList">
        {customers.map(c => <option key={c.id} value={c.name} />)}
      </datalist>

      <div className="flex justify-between items-center">
        <div><h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Users /> Clientes & Rede MLM</h1></div>
        <Button onClick={() => handleOpenModal()}><UserPlus size={20} /> Novo Cliente</Button>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setActiveTab('list')} className={`px-4 py-2 font-bold ${activeTab === 'list' ? 'text-brand-dark border-b-2 border-brand' : 'text-gray-500'}`}><Users size={18} className="inline mr-2"/> Lista Completa</button>
        <button onClick={() => setActiveTab('tree')} className={`px-4 py-2 font-bold ${activeTab === 'tree' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><Network size={18} className="inline mr-2"/> Diagrama de Rede</button>
      </div>

      {loading ? <p>Carregando...</p> : activeTab === 'list' ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
            <span className="text-sm font-bold text-gray-600 dark:text-gray-400 mr-2">Organizar lista por:</span>
            <button onClick={() => setSortType('name_asc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'name_asc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><ArrowDownAZ size={16}/> Ordem Alfabética</button>
            <button onClick={() => setSortType('name_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'name_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><ArrowUpAZ size={16}/> Ordem Inversa</button>
            <button onClick={() => setSortType('purchases_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'purchases_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><ShoppingCart size={16}/> Mais Compras</button>
            <button onClick={() => setSortType('referrals_desc')} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${sortType === 'referrals_desc' ? 'bg-brand text-yellow-900 font-bold' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}><Activity size={16}/> Mais Indicações</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedCustomers.map(c => {
              const refs = getReferralsCount(c.name);
              return (
                <Card key={c.id} className="flex flex-col relative overflow-hidden">
                  {refs > 0 && <div className="absolute top-0 right-0 bg-brand text-brand-dark text-xs font-bold px-3 py-1 rounded-bl-lg flex items-center gap-1"><Award size={12} /> {refs} Indicações</div>}
                  <div className="mb-4 pt-2">
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white">{c.name || 'Anônimo'}</h3>
                    {c.referredBy && <p className="text-xs text-blue-500 mt-1 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded inline-block">Indicado por: {c.referredBy}</p>}
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                    <div className="text-center"><p className="text-xs text-gray-500">Compras</p><p className="font-black text-lg text-gray-800 dark:text-white">{c.purchases || 0}</p></div>
                    <div className="flex gap-2">
                      <button onClick={() => handleOpenModal(c)} className="p-2 text-blue-500 bg-blue-50 dark:bg-blue-900/20 rounded-lg"><GitMerge size={18} /></button>
                      <button onClick={() => { if(window.confirm("Excluir?")) deleteCustomer(c.id); }} className="p-2 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-lg"><Trash2 size={18} /></button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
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
            <Input label="Quem Indicou? (Corrigir Autocomplete)" list="customerNamesList" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} />
            <p className="text-[10px] text-gray-500 italic mt-1">Ao começar a digitar, clique no nome que aparecer na lista para garantir que a indicação seja contada para a pessoa certa.</p>
          </div>

          <Button type="submit" className="mt-4">Salvar</Button>
        </form>
      </Modal>
    </div>
  );
};
