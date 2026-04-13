import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, doc, writeBatch, addDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; // <--- SEU UID AQUI!

  const fetchCustomers = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/customers`));
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) { console.error(error); } 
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

  const updateOrMergeCustomer = async (sourceId, newName) => {
    if (!adminUid) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", newName.trim()));
    const duplicateSnapshot = await getDocs(q);
    const sourceDoc = customers.find(c => c.id === sourceId);

    if (duplicateSnapshot.empty) {
      const batch = writeBatch(db);
      batch.update(doc(db, `admins/${adminUid}/customers`, sourceId), { name: newName.trim() });
      await batch.commit();
      await fetchCustomers();
      return { merged: false };
    }

    const targetDoc = duplicateSnapshot.docs[0];
    if (sourceId === targetDoc.id) return { merged: false };

    const batch = writeBatch(db);
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (sourceDoc.purchases || 0);
    batch.update(targetDoc.ref, { purchases: newTotalPurchases });

    const referralsQ = query(customersRef, where("referredBy", "==", sourceDoc.name));
    const referralsSnap = await getDocs(referralsQ);
    referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newName.trim() }));

    batch.delete(doc(db, `admins/${adminUid}/customers`, sourceId));
    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newName.trim() };
  };

  // NOVA FUNÇÃO: Rastrear Venda Automaticamente
  const trackCustomerPurchase = async (customerName, referredBy = '') => {
    if (!adminUid || !customerName) return;
    
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", customerName.trim()));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      // Cria o cliente se ele for novo, já somando 1 compra
      await addDoc(customersRef, { name: customerName.trim(), referredBy: referredBy.trim(), purchases: 1 });
    } else {
      // Atualiza o cliente existente
      const existingDoc = snapshot.docs[0];
      const newPurchases = (existingDoc.data().purchases || 0) + 1;
      const batch = writeBatch(db);
      batch.update(existingDoc.ref, { purchases: newPurchases });
      await batch.commit();
    }
  };

  return { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer, trackCustomerPurchase };
};
