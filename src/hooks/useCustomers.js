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
    await addDoc(collection(db, `admins/${adminUid}/customers`), { ...data, purchases: 0, totalSpent: 0, favoriteCookies: {}, favoriteDays: {} });
    await fetchCustomers();
  };

  const deleteCustomer = async (id) => {
    if (!adminUid) return;
    await deleteDoc(doc(db, `admins/${adminUid}/customers`, id));
    await fetchCustomers();
  };

  const updateOrMergeCustomer = async (sourceId, newData) => {
    if (!adminUid) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const newNameSafe = newData.name ? newData.name.trim() : '';
    const newReferredBySafe = newData.referredBy ? newData.referredBy.trim() : '';
    
    const q = query(customersRef, where("name", "==", newNameSafe));
    const duplicateSnapshot = await getDocs(q);
    const sourceDoc = customers.find(c => c.id === sourceId);

    if (duplicateSnapshot.empty) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { name: newNameSafe, referredBy: newReferredBySafe });
      await fetchCustomers();
      return { merged: false };
    }

    const targetDoc = duplicateSnapshot.docs[0];
    if (sourceId === targetDoc.id) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { referredBy: newReferredBySafe });
      await fetchCustomers();
      return { merged: false };
    }

    const batch = writeBatch(db);
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (sourceDoc.purchases || 0);
    const newTotalSpent = (targetDoc.data().totalSpent || 0) + (sourceDoc.totalSpent || 0);
    
    batch.update(targetDoc.ref, { purchases: newTotalPurchases, totalSpent: newTotalSpent, referredBy: newReferredBySafe || targetDoc.data().referredBy || '' });
    
    const referralsQ = query(customersRef, where("referredBy", "==", sourceDoc.name));
    const referralsSnap = await getDocs(referralsQ);
    referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newNameSafe }));

    batch.delete(doc(db, `admins/${adminUid}/customers`, sourceId));
    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newNameSafe };
  };

  // O NOVO RASTREADOR DE INTELIGÊNCIA
  const trackCustomerPurchase = async (customerName, referredBy = '', orderData = null) => {
    if (!adminUid || !customerName) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", customerName.trim()));
    const snapshot = await getDocs(q);

    // Extrai os dados do pedido (Dias da Semana e Cookies)
    let addedSpent = 0;
    let newItems = {};
    let dayOfWeek = null;
    
    if (orderData) {
      addedSpent = orderData.total || 0;
      if (orderData.date) {
        const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
        dayOfWeek = days[new Date(orderData.date).getDay()]; // Pega o dia da semana!
      }
      if (orderData.items) {
        orderData.items.forEach(item => { newItems[item.name] = item.quantity; });
      }
    }

    if (snapshot.empty) {
      // CLIENTE NOVO
      const favDays = dayOfWeek ? { [dayOfWeek]: 1 } : {};
      await addDoc(customersRef, { 
        name: customerName.trim(), referredBy: referredBy.trim(), 
        purchases: 1, totalSpent: addedSpent, 
        favoriteCookies: newItems, favoriteDays: favDays 
      });
    } else {
      // CLIENTE ANTIGO (Atualiza o Perfil dele)
      const existingDoc = snapshot.docs[0];
      const data = existingDoc.data();
      
      const updatedCookies = { ...(data.favoriteCookies || {}) };
      Object.keys(newItems).forEach(cookie => {
        updatedCookies[cookie] = (updatedCookies[cookie] || 0) + newItems[cookie];
      });

      const updatedDays = { ...(data.favoriteDays || {}) };
      if (dayOfWeek) {
        updatedDays[dayOfWeek] = (updatedDays[dayOfWeek] || 0) + 1;
      }

      await updateDoc(existingDoc.ref, { 
        purchases: (data.purchases || 0) + 1,
        totalSpent: (data.totalSpent || 0) + addedSpent,
        favoriteCookies: updatedCookies,
        favoriteDays: updatedDays
      });
    }
  };

  return { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer, trackCustomerPurchase };
};
