import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // SEU UID AQUI:
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  const fetchActiveProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const q = query(collection(db, `admins/${adminUid}/products`), where("visible", "==", true));
      const snapshot = await getDocs(q);
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao carregar catálogo:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const submitOnlineOrder = async (orderData) => {
    try {
      // 1. Salva o pedido na fila
      const orderRef = await addDoc(collection(db, "online_orders"), {
        ...orderData, adminUid, status: 'pending', createdAt: serverTimestamp()
      });

      // 2. MAGIA: Dá baixa automática no estoque do Catálogo!
      const items = orderData.items || [];
      const stockPromises = items.map(async (item) => {
        if (!item.id) return;
        const prodRef = doc(db, `admins/${adminUid}/products`, item.id);
        const prodSnap = await getDoc(prodRef);
        
        if (prodSnap.exists()) {
          const currentStock = prodSnap.data().stock || 0;
          // Subtrai o que foi comprado. Nunca deixa ficar negativo (Se a pessoa comprar mais do que tem, fica 0)
          const newStock = Math.max(0, currentStock - item.quantity);
          return updateDoc(prodRef, { stock: newStock });
        }
      });
      
      await Promise.all(stockPromises); // Espera todas as baixas concluírem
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
    } catch (error) {
      return false;
    }
  };

  return { products, loading, fetchActiveProducts, submitOnlineOrder, submitIdea };
};
