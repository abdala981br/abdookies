import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useOperations = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  // COLOQUE SEU UID AQUI:
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchPendingOrders = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const qOnline = query(collection(db, "online_orders"), where("status", "==", "pending"), where("adminUid", "==", adminUid));
      const qManual = query(collection(db, `admins/${adminUid}/reservations`), where("status", "==", "pending"));
      
      const snapOnline = await getDocs(qOnline);
      const snapManual = await getDocs(qManual);
      
      const allOrders = [
        ...snapOnline.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'online' })),
        ...snapManual.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'manual' }))
      ];
      setPendingOrders(allOrders);
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  const fetchSalesHistory = useCallback(async () => {
    if (!adminUid) return;
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/sales`));
      setSalesHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {}
  }, []);

  const registerSale = async (saleData) => {
    if (!adminUid) return false;
    try {
      await addDoc(collection(db, `admins/${adminUid}/sales`), { ...saleData, createdAt: serverTimestamp() });
      return true;
    } catch (error) { return false; }
  };

  const completeOrder = async (order) => {
    if (!adminUid) return;
    try {
      if (order.source === 'online') await updateDoc(doc(db, "online_orders", order.id), { status: "concluded" });
      else await updateDoc(doc(db, `admins/${adminUid}/reservations`, order.id), { status: "concluded" });
      
      await registerSale({
        customerName: order.customerInfo?.name || order.customerName,
        total: order.total,
        items: order.items,
        type: order.source === 'online' ? 'site_order' : 'manual_order',
        date: new Date().toISOString()
      });
      await fetchPendingOrders();
    } catch (error) {}
  };

  // NOVAS FUNÇÕES: Add Manual e Deletar
  const addManualOrder = async (orderData) => {
    if (!adminUid) return;
    try {
      await addDoc(collection(db, `admins/${adminUid}/reservations`), {
        ...orderData, status: 'pending', createdAt: serverTimestamp()
      });
      await fetchPendingOrders();
    } catch (error) {}
  };

  const deleteOrder = async (order) => {
    if (!adminUid) return;
    if(window.confirm("Certeza que deseja cancelar/excluir este pedido?")) {
      try {
        if (order.source === 'online') await deleteDoc(doc(db, "online_orders", order.id));
        else await deleteDoc(doc(db, `admins/${adminUid}/reservations`, order.id));
        await fetchPendingOrders();
      } catch (error) {}
    }
  };

  return { pendingOrders, salesHistory, loading, fetchPendingOrders, fetchSalesHistory, registerSale, completeOrder, addManualOrder, deleteOrder };
};
