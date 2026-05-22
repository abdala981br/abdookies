import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, doc, writeBatch, addDoc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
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
    await addDoc(collection(db, `admins/${adminUid}/customers`), { 
      ...data, purchases: 0, totalSpent: 0, favoriteCookies: {}, favoriteDays: {}, createdAt: new Date().toISOString()
    });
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
    
    const sourceDoc = customers.find(c => c.id === sourceId);
    const oldName = sourceDoc?.name || '';
    
    const newNameSafe = newData.name ? newData.name.trim() : '';
    const newReferredBySafe = newData.referredBy ? newData.referredBy.trim() : '';
    
    const q = query(customersRef, where("name", "==", newNameSafe));
    const duplicateSnapshot = await getDocs(q);

    const updateReferrals = async (oldName, newName, currentBatch = null) => {
      const batch = currentBatch || writeBatch(db);
      if (oldName && oldName !== newName) {
        const referralsQ = query(customersRef, where("referredBy", "==", oldName));
        const referralsSnap = await getDocs(referralsQ);
        referralsSnap.forEach(refDoc => batch.update(refDoc.ref, { referredBy: newName }));
      }
      if (!currentBatch) await batch.commit();
    };

    if (duplicateSnapshot.empty) {
      const batch = writeBatch(db);
      batch.update(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        name: newNameSafe, 
        referredBy: newReferredBySafe,
        purchases: Number(newData.purchases) || sourceDoc.purchases || 0,
        totalSpent: Number(newData.totalSpent) || sourceDoc.totalSpent || 0,
        lastPurchase: newData.lastPurchase || sourceDoc.lastPurchase || ''
      });
      await updateReferrals(oldName, newNameSafe, batch);
      await batch.commit();
      await fetchCustomers();
      return { merged: false };
    }

    const targetDoc = duplicateSnapshot.docs[0];
    if (sourceId === targetDoc.id) {
      await updateDoc(doc(db, `admins/${adminUid}/customers`, sourceId), { 
        referredBy: newReferredBySafe,
        purchases: Number(newData.purchases) || sourceDoc.purchases || 0,
        totalSpent: Number(newData.totalSpent) || sourceDoc.totalSpent || 0,
        lastPurchase: newData.lastPurchase || sourceDoc.lastPurchase || '' 
      });
      await fetchCustomers();
      return { merged: false };
    }

    const batch = writeBatch(db);
    const newTotalPurchases = (targetDoc.data().purchases || 0) + (Number(newData.purchases) || sourceDoc.purchases || 0);
    const newTotalSpent = (targetDoc.data().totalSpent || 0) + (Number(newData.totalSpent) || sourceDoc.totalSpent || 0);
    
    const targetCookies = targetDoc.data().favoriteCookies || {};
    const sourceCookies = sourceDoc.favoriteCookies || {};
    const mergedCookies = { ...targetCookies };
    Object.keys(sourceCookies).forEach(k => { mergedCookies[k] = (mergedCookies[k] || 0) + sourceCookies[k]; });

    const targetDays = targetDoc.data().favoriteDays || {};
    const sourceDays = sourceDoc.favoriteDays || {};
    const mergedDays = { ...targetDays };
    Object.keys(sourceDays).forEach(k => { mergedDays[k] = (mergedDays[k] || 0) + sourceDays[k]; });

    const date1 = targetDoc.data().lastPurchase || '';
    const date2 = newData.lastPurchase || sourceDoc.lastPurchase || '';
    const newestDate = date1 > date2 ? date1 : date2;

    batch.update(targetDoc.ref, { 
      purchases: newTotalPurchases, totalSpent: newTotalSpent, lastPurchase: newestDate,
      favoriteCookies: mergedCookies, favoriteDays: mergedDays,
      referredBy: newReferredBySafe || targetDoc.data().referredBy || '' 
    });
    
    await updateReferrals(oldName, newNameSafe, batch);
    batch.delete(doc(db, `admins/${adminUid}/customers`, sourceId));
    
    await batch.commit();
    await fetchCustomers();
    return { merged: true, newName: newNameSafe };
  };

  const trackCustomerPurchase = async (customerName, referredBy = '', orderData = null) => {
    if (!adminUid || !customerName || customerName === 'Venda Balcão') return;
    const customersRef = collection(db, `admins/${adminUid}/customers`);
    const q = query(customersRef, where("name", "==", customerName.trim()));
    const snapshot = await getDocs(q);

    let addedSpent = 0;
    let newItems = {};
    let dayOfWeek = null;
    let saleDateStr = new Date().toISOString().split('T')[0];
    
    if (orderData) {
      addedSpent = orderData.total || 0;
      if (orderData.date) {
        saleDateStr = orderData.date;
        const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
        const dateObj = new Date(orderData.date);
        dateObj.setMinutes(dateObj.getMinutes() + dateObj.getTimezoneOffset());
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
        purchases: 1, totalSpent: addedSpent, lastPurchase: saleDateStr,
        favoriteCookies: newItems, favoriteDays: favDays, createdAt: new Date().toISOString()
      });
    } else {
      const existingDoc = snapshot.docs[0];
      const data = existingDoc.data();
      
      const updatedCookies = { ...(data.favoriteCookies || {}) };
      Object.keys(newItems).forEach(cookie => { updatedCookies[cookie] = (updatedCookies[cookie] || 0) + newItems[cookie]; });

      const updatedDays = { ...(data.favoriteDays || {}) };
      if (dayOfWeek) updatedDays[dayOfWeek] = (updatedDays[dayOfWeek] || 0) + 1;

      const currentLastPurchase = data.lastPurchase || '';
      const newLastPurchase = saleDateStr > currentLastPurchase ? saleDateStr : currentLastPurchase;

      await updateDoc(existingDoc.ref, { 
        purchases: (data.purchases || 0) + 1, totalSpent: (data.totalSpent || 0) + addedSpent,
        lastPurchase: newLastPurchase,
        favoriteCookies: updatedCookies, favoriteDays: updatedDays
      });
    }
  };

  const fetchCustomerDossier = async (customerName) => {
    if (!adminUid || !customerName) return null;
    try {
      const salesQ = query(collection(db, `admins/${adminUid}/sales`), where("customerName", "==", customerName));
      const salesSnap = await getDocs(salesQ);
      const history = salesSnap.docs.map(doc => doc.data()).sort((a,b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));
      
      const ideasSnap = await getDocs(collection(db, `admins/${adminUid}/ideas`));
      const myIdeas = ideasSnap.docs.map(doc => doc.data()).filter(idea => idea.name && idea.name.includes(customerName));

      return { history, myIdeas };
    } catch (error) { return { history: [], myIdeas: [] }; }
  };
  
  const injectLegacyData = async (rawText) => {
    if (!adminUid || !rawText) return { success: false, msg: "Texto vazio." };
    setLoading(true);
    
    try {
      const lines = rawText.split('\n');
      let successCount = 0;

      for (const line of lines) {
        if (!line.trim()) continue;
        const [name, valStr, date] = line.split(';');
        if (!name || !valStr || !date) continue;

        const val = Number(valStr);

        // 1. Cria a venda retroativa no histórico de vendas (para o Extrato do Dashboard ler)
        await addDoc(collection(db, `admins/${adminUid}/sales`), {
          customerName: name.trim(),
          date: date.trim(),
          createdAt: date.trim(), 
          total: val,
          type: 'imported_legacy',
          items: [{ name: "Importado (Antigo)", price: val, quantity: 1 }]
        });

        // 2. Aciona o rastreador de clientes para criar o perfil do cliente e somar o LTV
        await trackCustomerPurchase(name.trim(), '', { total: val, date: date.trim(), items: [] });
        successCount++;
      }
      
      await fetchCustomers();
      return { success: true, count: successCount };
    } catch (error) {
      console.error(error);
      return { success: false, msg: "Erro ao processar o texto. Verifique o formato." };
    } finally {
      setLoading(false);
    }
  };

  return { customers, loading, fetchCustomers, addCustomer, deleteCustomer, updateOrMergeCustomer, trackCustomerPurchase, fetchCustomerDossier, injectLegacyData };
};
