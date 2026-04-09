import { useState, useCallback } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useStorefront = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const adminUid = import.meta.env.VITE_STORE_ADMIN_UID; // UID do dono da loja

  // Busca apenas produtos que estão visíveis (visible: true)
  const fetchActiveProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, `admins/${adminUid}/products`), 
        where("visible", "==", true)
      );
      const snapshot = await getDocs(q);
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao carregar catálogo:", error);
    } finally {
      setLoading(false);
    }
  }, [adminUid]);

  // Salva o pedido na coleção pública e retorna o ID
  const submitOnlineOrder = async (orderData) => {
    try {
      const orderRef = await addDoc(collection(db, "online_orders"), {
        ...orderData,
        adminUid, // Para o admin saber que é pra ele
        status: 'pending',
        createdAt: serverTimestamp()
      });
      return orderRef.id;
    } catch (error) {
      console.error("Erro ao salvar pedido:", error);
      throw error;
    }
  };

  return { products, loading, fetchActiveProducts, submitOnlineOrder };
};
