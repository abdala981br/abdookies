import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({
    revenue: 0, 
    profit: 0, 
    itemsSold: 0, 
    customersCount: 0,
    topProducts: [], // [{name, units, profit}]
    loyalCustomersPercent: 0
  });
  const [loading, setLoading] = useState(false);

  // SEU UID AQUI:
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchMetrics = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      // Puxa tudo de uma vez
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      
      let totalRevenue = 0;
      let totalItemsSold = 0;
      let totalProfit = 0;
      const productStats = {}; // { 'Cookie X': { units: 10, revenue: 100 } }

      // Percorre TODAS as vendas do histórico
      salesSnap.forEach(doc => {
        const sale = doc.data();
        totalRevenue += sale.total || 0;
        
        if (sale.items && Array.isArray(sale.items)) {
          sale.items.forEach(item => {
            const qty = Number(item.quantity) || 1;
            const itemPrice = Number(item.price) || 0;
            const itemRevenue = itemPrice * qty;
            
            // Simulação de Custo: (Futuramente cruzaremos com useInventory)
            // Por enquanto, assumimos um custo médio de 40% do valor de venda para não travar a tela
            const estimatedCost = itemRevenue * 0.40; 
            const itemProfit = itemRevenue - estimatedCost;

            totalItemsSold += qty;
            totalProfit += itemProfit;

            if (!productStats[item.name]) {
              productStats[item.name] = { name: item.name, units: 0, revenue: 0, profit: 0 };
            }
            productStats[item.name].units += qty;
            productStats[item.name].revenue += itemRevenue;
            productStats[item.name].profit += itemProfit;
          });
        }
      });

      // Transforma o dicionário de produtos num Array e ordena pelos Mais Lucrativos
      const topProductsArray = Object.values(productStats).sort((a, b) => b.profit - a.profit);

      // Calcula % de Clientes Fiéis (> 1 compra)
      let loyalCount = 0;
      customersSnap.forEach(doc => { if (doc.data().purchases > 1) loyalCount++; });
      const loyalPercent = customersSnap.size > 0 ? (loyalCount / customersSnap.size) * 100 : 0;

      setMetrics({
        revenue: totalRevenue,
        profit: totalProfit,
        itemsSold: totalItemsSold,
        customersCount: customersSnap.size,
        topProducts: topProductsArray,
        loyalCustomersPercent: loyalPercent
      });
    } catch (error) {
      console.error("Erro ao puxar métricas BI:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  return { metrics, loading, fetchMetrics };
};
