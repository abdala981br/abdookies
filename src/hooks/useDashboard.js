import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({
    revenue: 0, 
    profit: 0, 
    expenses: 0, 
    itemsSold: 0, 
    customersCount: 0, 
    topProducts: [], 
    loyalCustomersPercent: 0, 
    transactions: [], 
    topCustomers: [],
    loyaltyStats: { newCustPercent: 0, loyalPercent: 0, superLoyalPercent: 0 } 
  });
  
  const [loading, setLoading] = useState(false);
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchMetrics = useCallback(async (timeFilter = 'month') => {
    if (!adminUid) return;
    setLoading(true);
    try {
      // 1. PUXA TODAS AS TABELAS DO FIREBASE
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      const productsSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      const recipesSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      const ingredientsSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));
      const expensesSnap = await getDocs(collection(db, `admins/${adminUid}/expenses`));

      // 2. MAPEA CUSTOS DOS INGREDIENTES E RECEITAS
      const ingredientsMap = {};
      ingredientsSnap.forEach(doc => { ingredientsMap[doc.id] = doc.data(); });

      const recipeCostPerGram = {};
      recipesSnap.forEach(doc => {
        const recipe = doc.data();
        let totalCost = 0;
        if (recipe.ingredients) {
          recipe.ingredients.forEach(req => {
            const ing = ingredientsMap[req.ingredientId];
            if (ing) {
              let usageCost = (ing.packagePrice / ing.packageSize) * req.amount;
              if (ing.hasWaste) usageCost *= 1.02; 
              totalCost += usageCost;
            }
          });
        }
        recipeCostPerGram[doc.id] = recipe.yieldAmount > 0 ? (totalCost / recipe.yieldAmount) : 0;
      });

      const productCostMap = {};
      productsSnap.forEach(doc => {
        const prod = doc.data();
        let prodCost = 0;
        if (prod.recipeItems && prod.recipeItems.length > 0) {
          prod.recipeItems.forEach(item => {
            if (item.type === 'baseRecipe') prodCost += (recipeCostPerGram[item.id] || 0) * item.amount;
            else if (item.type === 'ingredient') {
              const ing = ingredientsMap[item.id];
              if (ing) {
                let usageCost = (ing.packagePrice / ing.packageSize) * item.amount;
                if (ing.hasWaste) usageCost *= 1.02;
                prodCost += usageCost;
              }
            }
          });
        }
        productCostMap[prod.name] = prodCost;
      });

      // 3. VARIÁVEIS ACUMULADORAS PARA OS GRÁFICOS
      let totalRevenue = 0;
      let totalGrossProfit = 0;
      let totalExpenses = 0;
      let totalItemsSold = 0;
      
      const productStats = {};
      const customerStats = {}; 
      const allTransactions = []; 
      
      const now = new Date();

      // 4. PROCESSA VENDAS (E Aplica o Filtro de Tempo)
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
          allTransactions.push({
            id: doc.id, type: 'sale', date: sale.date || sale.createdAt,
            amount: sale.total || 0, description: `Venda - ${sale.customerName || 'Balcão'}`, items: sale.items || []
          });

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
              const itemRevenue = itemPrice * qty;
              
              let unitCost = productCostMap[item.name] || 0;
              if (unitCost === 0) unitCost = itemPrice * 0.45; 
              
              const itemProfit = itemRevenue - (unitCost * qty);

              totalItemsSold += qty;
              totalGrossProfit += itemProfit;

              if (!productStats[item.name]) productStats[item.name] = { name: item.name, units: 0, profit: 0, revenue: 0 };
              productStats[item.name].units += qty;
              productStats[item.name].revenue += itemRevenue;
              productStats[item.name].profit += itemProfit;
            });
          }
          const saleTotalItemsRevenue = sale.items?.reduce((acc, i) => acc + (i.price * i.quantity), 0) || 0;
          totalGrossProfit += (sale.total || 0) - saleTotalItemsRevenue; 
        }
      });

      // 5. PROCESSA DESPESAS (E Aplica o Filtro)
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

      allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
      const topCustomersArray = Object.values(customerStats).sort((a, b) => b.purchases - a.purchases);
      const netProfit = totalGrossProfit - totalExpenses;
      const topProductsArray = Object.values(productStats).sort((a, b) => b.profit - a.profit);
      
      // 6. PROCESSA FIDELIDADE
      let newCount = 0;
      let loyalCount = 0;
      let superLoyalCount = 0;

      customersSnap.forEach(doc => { 
        const purchases = doc.data().purchases || 0;
        if (purchases >= 5) superLoyalCount++;
        else if (purchases >= 2) loyalCount++;
        else if (purchases === 1) newCount++;
      });
      
      const totalCust = newCount + loyalCount + superLoyalCount;
      const newCustPercent = totalCust > 0 ? (newCount / totalCust) * 100 : 0;
      const loyalPercent = totalCust > 0 ? (loyalCount / totalCust) * 100 : 0;
      const superLoyalPercent = totalCust > 0 ? (superLoyalCount / totalCust) * 100 : 0;

      // 7. ENTREGA PRO DASHBOARD
      setMetrics({
        revenue: totalRevenue, 
        profit: netProfit, 
        expenses: totalExpenses, 
        itemsSold: totalItemsSold,
        customersCount: totalCust, 
        topProducts: topProductsArray, 
        loyaltyStats: { newCustPercent, loyalPercent, superLoyalPercent },
        transactions: allTransactions, 
        topCustomers: topCustomersArray,
        loyalCustomersPercent: totalCust > 0 ? ((loyalCount + superLoyalCount) / totalCust) * 100 : 0
      });
    } catch (error) { console.error("Erro no fetchMetrics:", error); } 
    finally { setLoading(false); }
  }, []);

  return { metrics, loading, fetchMetrics };
};
