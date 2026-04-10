import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, doc, writeBatch, addDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => auth.currentUser?.uid;

  // Busca Clientes
  const fetchCustomers = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/customers`));
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar clientes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Adicionar Manual
  const addCustomer = async (data) => {
    const uid = getAdminUid();
    if (!uid) return;
    await addDoc(collection(db, `admins/${uid}/customers`), { ...data, purchases: 0 });
    await fetchCustomers();
  };

  // Excluir Manual
  const deleteCustomer = async (id) => {
    const uid = getAdminUid();
    if (!uid) return;
    await deleteDoc(doc(db, `admins/${uid}/customers`, id));
    await fetchCustomers();
  };

  // LÓGICA DE MERGE (UNIFICAÇÃO)
  const updateOrMergeCustomer = async (sourceId, newName) => {
    const uid = getAdminUid();
    if (!uid) return;
    
    const customersRef = collection(db, `admins/${uid}/customers`);
    const q = query(customersRef, where("name", "==", newName.trim()));
    const duplicateSnapshot = await getDocs(q);

    const sourceDoc = customers.find(c => c.id === sourceId);

    // Se NÃO tem nome igual, apenas atualiza
    if (duplicateSnapshot.empty) {
      const batch = writeBatch(db);
      batch.update(doc(db, `admins/${uid}/customers`, sourceId), { name: newName.trim() });
      await batch.commit();
      await fetchCustomers();
      return { merged: false };
    }

    // Se EXISTE, faz a unificação!
    const targetDoc = duplicateSnapshot.docs[0];
    if (sourceId === targetDoc.id) return { merged: false }; // Evita fundir com ele mesmo

    const batch = writeBatch(db);
    
    // Soma compras
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (sourceDoc.purchases || 0);
    batch.update(targetDoc.ref, { purchases: newTotalPurchases });

    // Move os "Filhos" indicados para o novo "Pai"
    const referralsQ = query(customersRef, where("referredBy", "==", sourceDoc.name));
    const referralsSnap = await getDocs(referralsQ);
    referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newName.trim() }));

    // Deleta o antigo
    batch.delete(doc(db, `admins/${uid}/customers`, sourceId));

    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newName.trim() };
  };

  return { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer };
};
