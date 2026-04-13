import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, serverTimestamp, query, where } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useOperations = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  
  // Busca pedidos pendentes (Reservations)
  const fetchPendingOrders = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      const q = query(collection(db, `admins/${uid}/reservations`), where("status", "==", "pending"));
      const snapshot = await getDocs(q);
      setPendingOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar pendentes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Busca histórico de vendas
  const fetchSalesHistory = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/sales`));
      setSalesHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar histórico:", error);
    }
  }, []);

  // PDV: Registrar Nova Venda Direta
  const registerSale = async (saleData) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      // 1. Salva na coleção de Vendas
      await addDoc(collection(db, `admins/${uid}/sales`), {
        ...saleData,
        date: new Date().toISOString(),
        createdAt: serverTimestamp()
      });

      // 2. Opcional: Se tiver cliente vinculado, a gente pode somar +1 lá no perfil dele depois.
      await fetchSalesHistory();
      return true;
    } catch (error) {
      console.error("Erro no PDV:", error);
      return false;
    }
  };

  // Concluir um pedido pendente (move para sales)
  const completeOrder = async (order) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      // Muda o status para concluded
      await updateDoc(doc(db, `admins/${uid}/reservations`, order.id), { status: "concluded" });
      
      // Registra como venda oficial
      await registerSale({
        customerName: order.customerName,
        total: order.total,
        items: order.items,
        type: 'online_order'
      });
      
      await fetchPendingOrders();
    } catch (error) {
      console.error("Erro ao concluir pedido:", error);
    }
  };

  return { 
    pendingOrders, salesHistory, loading, 
    fetchPendingOrders, fetchSalesHistory, registerSale, completeOrder 
  };
};
