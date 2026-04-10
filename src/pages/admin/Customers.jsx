import React, { useEffect, useState } from 'react';
import { Users, UserPlus, Edit, GitMerge, Trash2, Award } from 'lucide-react';
import { useCustomers } from '../../hooks/useCustomers';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Customers = () => {
  const { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer } = useCustomers();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  
  const [formData, setFormData] = useState({ name: '', phone: '', referredBy: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const handleOpenModal = (customer = null) => {
    if (customer) {
      setFormData({ name: customer.name, phone: customer.phone || '', referredBy: customer.referredBy || '' });
      setEditingCustomer(customer);
    } else {
      setFormData({ name: '', phone: '', referredBy: '' });
      setEditingCustomer(null);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (editingCustomer) {
        // Tenta fazer o Merge ou Atualização
        const result = await updateOrMergeCustomer(editingCustomer.id, formData.name);
        if (result.merged) {
          alert(`Sucesso! Os dados foram unidos com o perfil existente de "${result.newName}".`);
        }
      } else {
        // Cria novo
        await addCustomer(formData);
      }
      setIsModalOpen(false);
    } catch (error) {
      alert("Erro ao processar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Certeza que deseja excluir este cliente? O histórico de indicações pode ser afetado.")) {
      await deleteCustomer(id);
    }
  };

  // Conta quantas pessoas cada cliente indicou
  const getReferralsCount = (customerName) => {
    return customers.filter(c => c.referredBy === customerName).length;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
            <Users /> Clientes & Rede
          </h1>
          <p className="text-gray-500 text-sm">Gerencie clientes, compras e o programa Indique e Ganhe.</p>
        </div>
        <Button onClick={() => handleOpenModal()}><UserPlus size={20} /> Novo Cliente</Button>
      </div>

      {loading ? (
        <p className="text-gray-500 text-center py-10 animate-pulse">Carregando carteira de clientes...</p>
      ) : customers.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl shadow-sm">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200">Nenhum cliente ainda</h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map(customer => {
            const referrals = getReferralsCount(customer.name);
            return (
              <Card key={customer.id} className="flex flex-col relative overflow-hidden">
                {referrals > 0 && (
                  <div className="absolute top-0 right-0 bg-brand text-brand-dark text-xs font-bold px-3 py-1 rounded-bl-lg flex items-center gap-1">
                    <Award size={12} /> {referrals} Indicações
                  </div>
                )}
                
                <div className="mb-4 pt-2">
                  <h3 className="font-bold text-lg text-gray-800 dark:text-white">{customer.name}</h3>
                  <p className="text-sm text-gray-500">{customer.phone || 'Sem telefone'}</p>
                  {customer.referredBy && (
                    <p className="text-xs text-blue-500 mt-1 bg-blue-50 dark:bg-blue-900/20 inline-block px-2 py-1 rounded">
                      Indicado por: {customer.referredBy}
                    </p>
                  )}
                </div>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-gray-700">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Compras Pagas</p>
                    <p className="font-black text-gray-800 dark:text-white">{customer.purchases || 0}</p>
                  </div>
                  
                  <div className="flex gap-2">
                    <button onClick={() => handleOpenModal(customer)} className="p-2 text-blue-500 hover:text-blue-700 transition bg-blue-50 dark:bg-blue-900/20 rounded-lg" title="Editar / Fazer Merge">
                      <GitMerge size={18} />
                    </button>
                    <button onClick={() => handleDelete(customer.id)} className="p-2 text-red-500 hover:text-red-700 transition bg-red-50 dark:bg-red-900/20 rounded-lg" title="Excluir">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* MODAL CLIENTE */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCustomer ? "Editar Perfil (Auto-Merge)" : "Novo Cliente"}>
        <div className="mb-4 text-sm text-gray-500 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg flex items-start gap-2">
          <GitMerge className="shrink-0 text-brand mt-0.5" size={16} />
          <p><strong>Auto-Merge:</strong> Se você alterar o nome deste cliente para um nome que já existe no sistema, eles serão fundidos em um só!</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Nome Completo" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          <Input label="Telefone (WhatsApp)" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          <Input label="Quem o indicou? (Nome exato)" value={formData.referredBy} onChange={e => setFormData({...formData, referredBy: e.target.value})} />
          
          <Button type="submit" className="mt-4" disabled={isSubmitting}>
            {isSubmitting ? 'Processando...' : 'Salvar Cliente'}
          </Button>
        </form>
      </Modal>
    </div>
  );
};
