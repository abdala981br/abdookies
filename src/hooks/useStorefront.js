import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; // <-- MANTENHA O SEU UID AQUI COMO VOCÊ FEZ ANTES!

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
  }, [adminUid]);

  const submitOnlineOrder = async (orderData) => {
    try {
      const orderRef = await addDoc(collection(db, "online_orders"), {
        ...orderData, adminUid, status: 'pending', createdAt: serverTimestamp()
      });
      return orderRef.id;
    } catch (error) { throw error; }
  };

  // NOVA FUNÇÃO: Enviar Ideia/Feedback
  const submitIdea = async (ideaData) => {
    try {
      await addDoc(collection(db, `admins/${adminUid}/ideas`), {
        ...ideaData,
        upvotes: 1, // Começa com 1 voto (do próprio autor)
        createdAt: serverTimestamp()
      });
      return true;
    } catch (error) {
      console.error("Erro ao enviar ideia:", error);
      return false;
    }
  };

  return { products, loading, fetchActiveProducts, submitOnlineOrder, submitIdea };
};
