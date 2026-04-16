import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useCartStore } from './useCartStore'; // NOVO IMPORT!

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";
  
  const setBlockedDates = useCartStore(state => state.setBlockedDates);

  const fetchActiveProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const q = query(collection(db, `admins/${adminUid}/products`), where("visible", "==", true));
      const snapshot = await getDocs(q);
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      
      if (calSnap.exists()) {
        const dates = calSnap.data().blockedDates || [];
        setBlockedDates(dates); // JOGA PRO COFRE GLOBAL!
      }

    } catch (error) {
      console.error("Erro ao carregar loja:", error);
    } finally {
      setLoading(false);
    }
  }, [setBlockedDates]);

  const submitOnlineOrder = async (orderData) => {
    try {
      const orderRef = await addDoc(collection(db, "online_orders"), {
        ...orderData, adminUid, status: 'pending', createdAt: serverTimestamp()
      });

      const items = orderData.items || [];
      const stockPromises = items.map(async (item) => {
        if (!item.id) return;
        const prodRef = doc(db, `admins/${adminUid}/products`, item.id);
        const prodSnap = await getDoc(prodRef);
        
        if (prodSnap.exists()) {
          const currentStock = prodSnap.data().stock || 0;
          const newStock = Math.max(0, currentStock - item.quantity);
          return updateDoc(prodRef, { stock: newStock });
        }
      });
      
      await Promise.all(stockPromises); 
      return orderRef.id;
    } catch (error) { throw error; }
  };

  const submitIdea = async (ideaData) => {
    try {
      await addDoc(collection(db, `admins/${adminUid}/ideas`), {
        ...ideaData, upvotes: 1, createdAt: serverTimestamp()
      });
      return true;
    } catch (error) { return false; }
  };

  return { products, loading, fetchActiveProducts, submitOnlineOrder, submitIdea };
};
