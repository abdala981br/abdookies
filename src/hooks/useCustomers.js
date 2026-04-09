import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, doc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCustomers = (adminUid) => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Busca todos os clientes e monta a "Árvore de Indicações"
  const fetchCustomers = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const ref = collection(db, `admins/${adminUid}/customers`);
      const snapshot = await getDocs(ref);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCustomers(data);
    } catch (error) {
      console.error("Erro ao buscar clientes:", error);
    } finally {
      setLoading(false);
    }
  }, [adminUid]);

  // LÓGICA COMPLEXA DE MERGE (UNIFICAÇÃO)
  const updateOrMergeCustomer = async (sourceCustomerId, newName) => {
    if (!adminUid) return;
    
    try {
      const customersRef = collection(db, `admins/${adminUid}/customers`);
      
      // 1. Verifica se já existe um cliente com o "newName" (case insensitive simplificado)
      const q = query(customersRef, where("name", "==", newName.trim()));
      const duplicateSnapshot = await getDocs(q);

      const sourceCustomerDoc = customers.find(c => c.id === sourceCustomerId);

      // Se NÃO existe duplicata, apenas atualiza o nome normalmente
      if (duplicateSnapshot.empty) {
        const batch = writeBatch(db);
        const docRef = doc(db, `admins/${adminUid}/customers`, sourceCustomerId);
        batch.update(docRef, { name: newName.trim() });
        await batch.commit();
        await fetchCustomers();
        return { success: true, merged: false };
      }

      // Se EXISTE, iniciamos o Merge (Unificação)
      const targetCustomerDoc = duplicateSnapshot.docs[0];
      const targetCustomerId = targetCustomerDoc.id;

      // Impede merge com ele mesmo
      if (sourceCustomerId === targetCustomerId) return { success: true, merged: false };

      const batch = writeBatch(db);
      const targetData = targetCustomerDoc.data();

      // A) Soma a quantidade de compras do Source no Target
      const newTotalPurchases = (targetData.purchases || 0) + (sourceCustomerDoc.purchases || 0);
      batch.update(targetCustomerDoc.ref, { purchases: newTotalPurchases });

      // B) Atualiza Histórico de Vendas (Sales)
      const salesQuery = query(collection(db, `admins/${adminUid}/sales`), where("customerId", "==", sourceCustomerId));
      const salesSnap = await getDocs(salesQuery);
      salesSnap.forEach(sale => batch.update(sale.ref, { customerId: targetCustomerId, customerName: newName }));

      // C) Atualiza Encomendas Pendentes (Reservations)
      const resQuery = query(collection(db, `admins/${adminUid}/reservations`), where("customerId", "==", sourceCustomerId));
      const resSnap = await getDocs(resQuery);
      resSnap.forEach(res => batch.update(res.ref, { customerId: targetCustomerId, customerName: newName }));

      // D) Atualiza Indicações (Quem foi indicado pelo Source agora é indicado pelo Target)
      const referralsQuery = query(collection(db, `admins/${adminUid}/customers`), where("referredBy", "==", sourceCustomerId));
      const referralsSnap = await getDocs(referralsQuery);
      referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: targetCustomerId }));

      // E) Deleta o cadastro antigo (Source)
      const sourceRef = doc(db, `admins/${adminUid}/customers`, sourceCustomerId);
      batch.delete(sourceRef);

      // Executa toda a operação de uma vez
      await batch.commit();
      await fetchCustomers(); // Atualiza o estado
      
      return { success: true, merged: true, message: "Clientes unificados com sucesso!" };

    } catch (error) {
      console.error("Erro no Merge de Clientes:", error);
      return { success: false, error };
    }
  };

  return {
    customers,
    loading,
    fetchCustomers,
    updateOrMergeCustomer
  };
};
