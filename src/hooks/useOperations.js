import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useOperations = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => "t10jLgBCkvTn2AtimF3hEWc5lLw1";
  

  const fetchPendingOrders = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      // Puxa tanto online_orders pendentes quanto reservations
      const qOnline = query(collection(db, "online_orders"), where("status", "==", "pending"), where("adminUid", "==", uid));
      const qManual = query(collection(db, `admins/${uid}/reservations`), where("status", "==", "pending"));
      
      const snapOnline = await getDocs(qOnline);
      const snapManual = await getDocs(qManual);
      
      const allOrders = [
        ...snapOnline.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'online' })),
        ...snapManual.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'manual' }))
      ];
      
      setPendingOrders(allOrders);
    } catch (error) {
      console.error("Erro ao buscar pendentes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSalesHistory = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/sales`));
      setSalesHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {}
  }, []);

  const registerSale = async (saleData) => {
    const uid = getAdminUid();
    if (!uid) return false;
    try {
      await addDoc(collection(db, `admins/${uid}/sales`), {
        ...saleData, createdAt: serverTimestamp()
      });
      return true;
    } catch (error) { return false; }
  };

  const completeOrder = async (order) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      if (order.source === 'online') {
        await updateDoc(doc(db, "online_orders", order.id), { status: "concluded" });
      } else {
        await updateDoc(doc(db, `admins/${uid}/reservations`, order.id), { status: "concluded" });
      }
      
      await registerSale({
        customerName: order.customerInfo?.name || order.customerName,
        total: order.total,
        items: order.items,
        type: order.source === 'online' ? 'site_order' : 'manual_order',
        date: new Date().toISOString()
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
