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
    } catch (error) { console.error("Erro ao buscar clientes:", error); } 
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

  // A LÓGICA DE MERGE (AGRUPAMENTO E CORREÇÃO) À PROVA DE FALHAS
  const updateOrMergeCustomer = async (sourceId, newData) => {
    if (!adminUid) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    
    // Pega o nome antigo (para saber de quem eram os "filhos" na árvore)
    const sourceDoc = customers.find(c => c.id === sourceId);
    const oldName = sourceDoc?.name || '';
    
    const newNameSafe = newData.name ? newData.name.trim() : '';
    const newReferredBySafe = newData.referredBy ? newData.referredBy.trim() : '';
    
    const q = query(customersRef, where("name", "==", newNameSafe));
    const duplicateSnapshot = await getDocs(q);

    // FUNÇÃO INTERNA: Transfere os "filhotes" do nome velho pro nome novo!
    const updateReferrals = async (oldName, newName, currentBatch = null) => {
      const batch = currentBatch || writeBatch(db);
      if (oldName && oldName !== newName) {
        const referralsQ = query(customersRef, where("referredBy", "==", oldName));
        const referralsSnap = await getDocs(referralsQ);
        referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newName }));
      }
      if (!currentBatch) await batch.commit();
    };

    // CENÁRIO 1: NÃO tem nome duplicado, APENAS ATUALIZA O CLIENTE
    if (duplicateSnapshot.empty) {
      const batch = writeBatch(db);
      batch.update(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        name: newNameSafe,
        referredBy: newReferredBySafe
      });
      // Avisa a árvore que o nome dele mudou
      await updateReferrals(oldName, newNameSafe, batch);
      await batch.commit();
      
      await fetchCustomers();
      return { merged: false };
    }

    const targetDoc = duplicateSnapshot.docs[0];
    
    // CENÁRIO 2: Se a busca achou o próprio cliente, só atualiza quem indicou ele
    if (sourceId === targetDoc.id) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        referredBy: newReferredBySafe 
      });
      await fetchCustomers();
      return { merged: false };
    }

    // CENÁRIO 3: DUPLICADO! O cliente já existia, FAZ O MERGE!
    const batch = writeBatch(db);
    
    // 1. Soma o dinheiro (LTV) e as compras
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (sourceDoc.purchases || 0);
    const newTotalSpent = (targetDoc.data().totalSpent || 0) + (sourceDoc.totalSpent || 0);
    
    // 2. Soma as preferências de cookies e dias
    const targetCookies = targetDoc.data().favoriteCookies || {};
    const sourceCookies = sourceDoc.favoriteCookies || {};
    const mergedCookies = { ...targetCookies };
    Object.keys(sourceCookies).forEach(k => { mergedCookies[k] = (mergedCookies[k] || 0) + sourceCookies[k]; });

    const targetDays = targetDoc.data().favoriteDays || {};
    const sourceDays = sourceDoc.favoriteDays || {};
    const mergedDays = { ...targetDays };
    Object.keys(sourceDays).forEach(k => { mergedDays[k] = (mergedDays[k] || 0) + sourceDays[k]; });

    batch.update(targetDoc.ref, { 
      purchases: newTotalPurchases, 
      totalSpent: newTotalSpent, 
      favoriteCookies: mergedCookies,
      favoriteDays: mergedDays,
      referredBy: newReferredBySafe || targetDoc.data().referredBy || '' 
    });
    
    // 3. Transfere os indicados do perfil apagado para o perfil sobrevivente
    await updateReferrals(oldName, newNameSafe, batch);

    // 4. Deleta o perfil extra que ficou pra trás
    batch.delete(doc(db, `admins/${adminUid}/customers`, sourceId));
    
    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newNameSafe };
  };

  const trackCustomerPurchase = async (customerName, referredBy = '', orderData = null) => {
    if (!adminUid || !customerName) return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", customerName.trim()));
    const snapshot = await getDocs(q);

    let addedSpent = 0;
    let newItems = {};
    let dayOfWeek = null;
    
    if (orderData) {
      addedSpent = orderData.total || 0;
      if (orderData.date) {
        const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
        const dateObj = new Date(orderData.date);
        dateObj.setMinutes(dateObj.getMinutes() + dateObj.getTimezoneOffset()); // Corrige o bug de fuso horário
        dayOfWeek = days[dateObj.getDay()];
      }
      if (orderData.items) {
        orderData.items.forEach(item => { newItems[item.name] = item.quantity; });
      }
    }

    if (snapshot.empty) {
      const favDays = dayOfWeek ? { [dayOfWeek]: 1 } : {};
      await addDoc(customersRef, { 
        name: customerName.trim(), referredBy: referredBy.trim(), 
        purchases: 1, totalSpent: addedSpent, 
        favoriteCookies: newItems, favoriteDays: favDays 
      });
    } else {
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
