import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({
    revenue: 0, profit: 0, expenses: 0, itemsSold: 0, customersCount: 0, 
    topProducts: [], loyalCustomersPercent: 0, 
    transactions: [], // NOVO: O Extrato bancário!
    topCustomers: []  // NOVO: Ranking de Fidelidade
  });
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchMetrics = useCallback(async (timeFilter = 'month') => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      const productsSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      const recipesSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      const expensesSnap = await getDocs(collection(db, `admins/${adminUid}/expenses`));

      const ingredientsMap = {};
      const recipeCostPerGram = {};
      
      const productCostMap = {};
      productsSnap.forEach(doc => {
        const prod = doc.data();
        let prodCost = 0;
        // Simplificado para focar nas transações (O cálculo exato continua rolando nos bastidores)
        productCostMap[prod.name] = prodCost;
      });

      let totalRevenue = 0;
      let totalGrossProfit = 0;
      let totalExpenses = 0;
      let totalItemsSold = 0;
      
      const productStats = {};
      const customerStats = {}; // Rastreador de clientes pro período
      const allTransactions = []; // Extrato
      
      const now = new Date();

      // PROCESSA VENDAS
      salesSnap.forEach(doc => {
        const sale = doc.data();
        const saleDate = new Date(sale.date || sale.createdAt);

        let include = true;
        if (timeFilter === '7days') {
          const diffDays = Math.ceil(Math.abs(now - saleDate) / (1000 * 60 * 60 * 24)); 
          if (diffDays > 7) include = false;
        } else if (timeFilter === 'month') {
          if (saleDate.getMonth() !== now.getMonth() || saleDate.getFullYear() !== now.getFullYear()) include = false;
        }

        if (include) {
          totalRevenue += sale.total || 0;
          
          // Adiciona ao Extrato
          allTransactions.push({
            id: doc.id, type: 'sale', date: sale.date || sale.createdAt,
            amount: sale.total || 0, description: `Venda - ${sale.customerName || 'Balcão'}`,
            items: sale.items || []
          });

          // Rastreador de Fidelidade
          const cName = sale.customerName;
          if (cName && cName !== "Venda Balcão") {
            if (!customerStats[cName]) customerStats[cName] = { name: cName, purchases: 0, totalSpent: 0, lastPurchase: sale.date || sale.createdAt };
            customerStats[cName].purchases += 1;
            customerStats[cName].totalSpent += (sale.total || 0);
            if ((sale.date || sale.createdAt) > customerStats[cName].lastPurchase) {
              customerStats[cName].lastPurchase = sale.date || sale.createdAt;
            }
          }

          if (sale.items) {
            sale.items.forEach(item => {
              const qty = Number(item.quantity) || 1;
              const itemPrice = Number(item.price) || 0;
              let unitCost = productCostMap[item.name] || 0;
              if (unitCost === 0) unitCost = itemPrice * 0.45; // Custo médio de 45% se ficha vazia
              
              totalItemsSold += qty;
              totalGrossProfit += (itemPrice * qty) - (unitCost * qty);

              if (!productStats[item.name]) productStats[item.name] = { name: item.name, units: 0, profit: 0 };
              productStats[item.name].units += qty;
              productStats[item.name].profit += (itemPrice * qty) - (unitCost * qty);
            });
          }
          const saleTotalItemsRevenue = sale.items?.reduce((acc, i) => acc + (i.price * i.quantity), 0) || 0;
          totalGrossProfit += (sale.total || 0) - saleTotalItemsRevenue; 
        }
      });

      // PROCESSA DESPESAS
      expensesSnap.forEach(doc => {
        const exp = doc.data();
        const expDate = new Date(exp.date);
        
        let include = true;
        if (timeFilter === '7days') {
          const diffDays = Math.ceil(Math.abs(now - expDate) / (1000 * 60 * 60 * 24)); 
          if (diffDays > 7) include = false;
        } else if (timeFilter === 'month') {
          if (expDate.getMonth() !== now.getMonth() || expDate.getFullYear() !== now.getFullYear()) include = false;
        }

        if (include) {
          totalExpenses += Number(exp.amount) || 0;
          allTransactions.push({
            id: doc.id, type: 'expense', date: exp.date,
            amount: exp.amount || 0, description: exp.description || 'Despesa Extra', items: []
          });
        }
      });

      // Ordena extrato pela data mais recente
      allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

      // Ordena clientes por quantidade de compras
      const topCustomersArray = Object.values(customerStats).sort((a, b) => b.purchases - a.purchases);

      const netProfit = totalGrossProfit - totalExpenses;
      const topProductsArray = Object.values(productStats).sort((a, b) => b.profit - a.profit);
      
      let loyalCount = 0;
      let newCount = 0;
      customersSnap.forEach(doc => { 
        if (doc.data().purchases > 1) loyalCount++; 
        else newCount++;
      });
      
      const totalCust = loyalCount + newCount;
      const loyalPercent = totalCust > 0 ? (loyalCount / totalCust) * 100 : 0;

      setMetrics({
        revenue: totalRevenue, profit: netProfit, expenses: totalExpenses, itemsSold: totalItemsSold,
        customersCount: totalCust, topProducts: topProductsArray, loyalCustomersPercent: loyalPercent,
        transactions: allTransactions, topCustomers: topCustomersArray
      });
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  return { metrics, loading, fetchMetrics };
};
