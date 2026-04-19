import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCatalog = () => {
  const [products, setProducts] = useState([]);
  
  // AGORA BLOCKED DATES É UM ARRAY DE OBJETOS: { id, startDate, endDate, reason }
  const [blockedDates, setBlockedDates] = useState([]); 
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  const fetchProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/products`));
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      if (calSnap.exists()) setBlockedDates(calSnap.data().blockedPeriods || []);
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  const addProduct = async (productData) => {
    if (!adminUid) return;
    await addDoc(collection(db, `admins/${adminUid}/products`), { ...productData, stock: 0, nextBatchDate: '' });
    await fetchProducts();
  };

  const updateProduct = async (productId, updatedData) => {
    if (!adminUid) return;
    await updateDoc(doc(db, `admins/${adminUid}/products`, productId), updatedData);
    await fetchProducts();
  };

  const deleteProduct = async (productId) => {
    if (!adminUid) return;
    await deleteDoc(doc(db, `admins/${adminUid}/products`, productId));
    await fetchProducts();
  };

  const batchUpdateStock = async (updates) => {
    if (!adminUid) return;
    try {
      const promises = updates.map(upd => {
        const prodRef = doc(db, `admins/${adminUid}/products`, upd.productId);
        return updateDoc(prodRef, { stock: upd.newStock, nextBatchDate: upd.date });
      });
      await Promise.all(promises);
      await fetchProducts();
      return true;
    } catch (error) { return false; }
  };

  // NOVA LÓGICA DE CALENDÁRIO: Adiciona um Período (Pode ser 1 dia ou um intervalo)
  const addBlockedPeriod = async (period) => {
    if (!adminUid) return;
    const newPeriod = { id: Date.now().toString(), ...period };
    const newBlocked = [...blockedDates, newPeriod];
    await setDoc(doc(db, `admins/${adminUid}/config`, 'calendar'), { blockedPeriods: newBlocked }, { merge: true });
    await fetchProducts();
  };

  const removeBlockedPeriod = async (periodId) => {
    if (!adminUid) return;
    const newBlocked = blockedDates.filter(p => p.id !== periodId);
    await setDoc(doc(db, `admins/${adminUid}/config`, 'calendar'), { blockedPeriods: newBlocked }, { merge: true });
    await fetchProducts();
  };

  return { products, blockedDates, loading, fetchProducts, addProduct, updateProduct, deleteProduct, batchUpdateStock, addBlockedPeriod, removeBlockedPeriod };
};
