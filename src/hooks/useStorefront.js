import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore'; // TIROU O QUERY E WHERE DAQUI
import { db } from '../services/firebase';

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchActiveProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      // AGORA ELE PUXA TODOS OS PRODUTOS DO BANCO!
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/products`));
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
    } catch (error) {
      console.error("Erro ao carregar catálogo:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBlockedDates = async () => {
    if (!adminUid) return [];
    try {
      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      return calSnap.exists() ? (calSnap.data().blockedPeriods || []) : []; // Puxa os periodos
    } catch (error) { return []; }
  };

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

  return { products, loading, fetchActiveProducts, fetchBlockedDates, submitOnlineOrder, submitIdea };
};
