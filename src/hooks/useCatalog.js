import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCatalog = () => {
  const [products, setProducts] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]); // NOVO
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  const fetchProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/products`));
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Puxa as Folgas também!
      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      if (calSnap.exists()) setBlockedDates(calSnap.data().blockedDates || []);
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

  // Salva Folgas
  const toggleBlockedDate = async (dateStr) => {
    if (!adminUid) return;
    let newBlocked = [...blockedDates];
    if (newBlocked.includes(dateStr)) newBlocked = newBlocked.filter(d => d !== dateStr);
    else newBlocked.push(dateStr);

    await setDoc(doc(db, `admins/${adminUid}/config`, 'calendar'), { blockedDates: newBlocked }, { merge: true });
    await fetchProducts();
  };

  return { products, blockedDates, loading, fetchProducts, addProduct, updateProduct, deleteProduct, batchUpdateStock, toggleBlockedDate };
};
