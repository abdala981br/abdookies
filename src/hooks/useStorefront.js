import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]); // A variável que guarda as folgas
  const [loading, setLoading] = useState(false);
  
  // COLOQUE SEU UID AQUI!
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchActiveProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      // 1. Puxa os Cookies
      const q = query(collection(db, `admins/${adminUid}/products`), where("visible", "==", true));
      const snapshot = await getDocs(q);
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      // 2. Puxa as Folgas/Feriados
      const calRef = doc(db, `admins/${adminUid}/config`, 'calendar');
      const calSnap = await getDoc(calRef);
      
      if (calSnap.exists()) {
        const datasBloqueadas = calSnap.data().blockedDates || [];
        setBlockedDates(datasBloqueadas);
        // LOG PARA INVESTIGAÇÃO NO F12
        console.log("Feriados encontrados no Banco de Dados:", datasBloqueadas);
      } else {
        setBlockedDates([]);
        console.log("Nenhum calendário de feriado encontrado no Banco de Dados.");
      }

    } catch (error) {
      console.error("Erro ao carregar loja pública:", error);
    } finally {
      setLoading(false);
    }
  }, []);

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
    } catch (error) { 
      console.error("Erro ao fechar pedido:", error);
      throw error; 
    }
  };

  const submitIdea = async (ideaData) => {
    try {
      await addDoc(collection(db, `admins/${adminUid}/ideas`), {
        ...ideaData, upvotes: 1, createdAt: serverTimestamp()
      });
      return true;
    } catch (error) { return false; }
  };

  return { products, blockedDates, loading, fetchActiveProducts, submitOnlineOrder, submitIdea };
};
