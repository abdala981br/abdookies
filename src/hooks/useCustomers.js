import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, doc, writeBatch, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchCustomers = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/customers`));
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {} 
    finally { setLoading(false); }
  }, []);

  const addCustomer = async (data) => {
    if (!adminUid) return;
    await addDoc(collection(db, `admins/${adminUid}/customers`), { ...data, purchases: 0 });
    await fetchCustomers();
  };

  const deleteCustomer = async (id) => {
    if (!adminUid) return;
    await deleteDoc(doc(db, `admins/${adminUid}/customers`, id));
    await fetchCustomers();
  };

  // A FUNÇÃO CORRIGIDA ESTÁ AQUI
  const updateOrMergeCustomer = async (sourceId, newData) => {
    if (!adminUid) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    
    // O newData.name agora é garantido ser string
    const newNameSafe = newData.name ? newData.name.trim() : '';
    const newReferredBySafe = newData.referredBy ? newData.referredBy.trim() : '';
    
    const q = query(customersRef, where("name", "==", newNameSafe));
    const duplicateSnapshot = await getDocs(q);
    const sourceDoc = customers.find(c => c.id === sourceId);

    // Se NÃO tem nome duplicado, APENAS ATUALIZA O CLIENTE (Nome e Indicação)
    if (duplicateSnapshot.empty) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        name: newNameSafe,
        referredBy: newReferredBySafe
      });
      await fetchCustomers();
      return { merged: false };
    }

    const targetDoc = duplicateSnapshot.docs[0];
    
    // Se ele achou ele mesmo na busca, só atualiza os dados
    if (sourceId === targetDoc.id) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        referredBy: newReferredBySafe 
      });
      await fetchCustomers();
      return { merged: false };
    }

    // SE ACHOU DUPLICADO DE VERDADE, FAZ O MERGE!
    const batch = writeBatch(db);
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (sourceDoc.purchases || 0);
    
    batch.update(targetDoc.ref, { 
      purchases: newTotalPurchases,
      referredBy: newReferredBySafe || targetDoc.data().referredBy || ''
    });

    const referralsQ = query(customersRef, where("referredBy", "==", sourceDoc.name));
    const referralsSnap = await getDocs(referralsQ);
    referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newNameSafe }));

    batch.delete(doc(db, `admins/${adminUid}/customers`, sourceId));
    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newNameSafe };
  };

  const trackCustomerPurchase = async (customerName, referredBy = '') => {
    if (!adminUid || !customerName) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", customerName.trim()));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      await addDoc(customersRef, { name: customerName.trim(), referredBy: referredBy.trim(), purchases: 1 });
    } else {
      const existingDoc = snapshot.docs[0];
      const newPurchases = (existingDoc.data().purchases || 0) + 1;
      await updateDoc(existingDoc.ref, { purchases: newPurchases });
    }
  };

  return { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer, trackCustomerPurchase };
};
