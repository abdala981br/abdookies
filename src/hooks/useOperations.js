import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useOperations = () => {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchPendingOrders = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const qOnline = query(collection(db, "online_orders"), where("status", "==", "pending"), where("adminUid", "==", adminUid));
      const qManual = query(collection(db, `admins/${adminUid}/reservations`), where("status", "==", "pending"));
      const snapOnline = await getDocs(qOnline);
      const snapManual = await getDocs(qManual);
      let allOrders = [
        ...snapOnline.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'online' })),
        ...snapManual.docs.map(doc => ({ id: doc.id, ...doc.data(), source: 'manual' }))
      ];
      allOrders = allOrders.sort((a, b) => {
        const dateA = a.customerInfo?.date || a.date || '9999-12-31';
        const dateB = b.customerInfo?.date || b.date || '9999-12-31';
        return dateA.localeCompare(dateB);
      });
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

  const deductStock = async (items) => {
    if (!items) return;
    const promises = items.map(async (item) => {
      const prodRef = doc(db, `admins/${adminUid}/products`, item.id);
      const prodSnap = await getDoc(prodRef);
      if (prodSnap.exists()) {
        const currentStock = prodSnap.data().stock || 0;
        const newStock = Math.max(0, currentStock - item.quantity);
        return updateDoc(prodRef, { stock: newStock });
      }
    });
    await Promise.all(promises);
  };

  const registerSale = async (saleData) => {
    if (!adminUid) return false;
    try {
      await addDoc(collection(db, `admins/${adminUid}/sales`), { ...saleData, createdAt: serverTimestamp() });
      if (saleData.type === 'pos' || saleData.type === 'quick_sale') {
        await deductStock(saleData.items);
      }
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

  const addManualOrder = async (orderData) => {
    if (!adminUid) return;
    try {
      await addDoc(collection(db, `admins/${adminUid}/reservations`), { ...orderData, status: 'pending', createdAt: serverTimestamp() });
      await deductStock(orderData.items);
      await fetchPendingOrders();
    } catch (error) {}
  };

  // NOVA FUNÇÃO: EDITAR DADOS DO CLIENTE NO PEDIDO ANTES DE ENTREGAR
  const updateOrder = async (editedOrder) => {
    if (!adminUid) return;
    try {
      const updatedData = {};
      if (editedOrder.source === 'online') {
        updatedData.customerInfo = { ...editedOrder.customerInfo, name: editedOrder.editName, referredBy: editedOrder.editRefBy };
        await updateDoc(doc(db, "online_orders", editedOrder.id), updatedData);
      } else {
        updatedData.customerName = editedOrder.editName;
        updatedData.referredBy = editedOrder.editRefBy;
        await updateDoc(doc(db, `admins/${adminUid}/reservations`, editedOrder.id), updatedData);
      }
      await fetchPendingOrders();
    } catch (error) {}
  };

  const deleteOrder = async (order) => {
    if (!adminUid) return;
    if(window.confirm("Certeza que deseja cancelar este pedido? (O estoque NÃO voltará automaticamente, ajuste no catálogo se necessário)")) {
      try {
        if (order.source === 'online') await deleteDoc(doc(db, "online_orders", order.id));
        else await deleteDoc(doc(db, `admins/${adminUid}/reservations`, order.id));
        await fetchPendingOrders();
      } catch (error) {}
    }
  };

  return { pendingOrders, salesHistory, loading, fetchPendingOrders, fetchSalesHistory, registerSale, completeOrder, addManualOrder, updateOrder, deleteOrder };
};
