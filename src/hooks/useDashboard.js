import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({ revenue: 0, salesCount: 0, customersCount: 0 });
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => auth.currentUser?.uid;

  const fetchMetrics = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;

    setLoading(true);
    try {
      // Puxa vendas e clientes
      const salesSnap = await getDocs(collection(db, `admins/${uid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${uid}/customers`));

      let totalRevenue = 0;
      salesSnap.forEach(doc => { totalRevenue += doc.data().total || 0; });

      setMetrics({
        revenue: totalRevenue,
        salesCount: salesSnap.size,
        customersCount: customersSnap.size
      });
    } catch (error) {
      console.error("Erro ao puxar métricas:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  return { metrics, loading, fetchMetrics };
};
