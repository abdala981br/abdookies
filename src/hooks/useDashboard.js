import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({
    revenue: 0, profit: 0, itemsSold: 0, customersCount: 0, topProducts: [], loyalCustomersPercent: 0
  });
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  // AGORA ELE RECEBE O FILTRO DE TEMPO!
  const fetchMetrics = useCallback(async (timeFilter = 'all') => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      const productsSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      const recipesSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      const ingredientsSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));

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
              const costPerUnit = ing.packagePrice / ing.packageSize;
              let usageCost = costPerUnit * req.amount;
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

      let totalRevenue = 0;
      let totalItemsSold = 0;
      let totalProfit = 0;
      const productStats = {};

      const now = new Date();

      salesSnap.forEach(doc => {
        const sale = doc.data();
        const saleDate = new Date(sale.date || sale.createdAt);

        // LÓGICA DO FILTRO DE TEMPO
        let include = true;
        if (timeFilter === '7days') {
          const diffTime = Math.abs(now - saleDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          if (diffDays > 7) include = false;
        } else if (timeFilter === 'month') {
          if (saleDate.getMonth() !== now.getMonth() || saleDate.getFullYear() !== now.getFullYear()) {
            include = false;
          }
        }

        if (include) {
          totalRevenue += sale.total || 0;
          if (sale.items) {
            sale.items.forEach(item => {
              const qty = Number(item.quantity) || 1;
              const itemPrice = Number(item.price) || 0;
              const itemRevenue = itemPrice * qty;
              let unitCost = productCostMap[item.name] || 0;
              if (unitCost === 0) unitCost = itemPrice * 0.45;

              const itemProfit = itemRevenue - (unitCost * qty);

              totalItemsSold += qty;
              totalProfit += itemProfit;

              if (!productStats[item.name]) productStats[item.name] = { name: item.name, units: 0, revenue: 0, profit: 0 };
              productStats[item.name].units += qty;
              productStats[item.name].revenue += itemRevenue;
              productStats[item.name].profit += itemProfit;
            });
          }
          const saleTotalItemsRevenue = sale.items?.reduce((acc, i) => acc + (i.price * i.quantity), 0) || 0;
          totalProfit += (sale.total || 0) - saleTotalItemsRevenue; 
        }
      });

      const topProductsArray = Object.values(productStats).sort((a, b) => b.profit - a.profit);
      let loyalCount = 0;
      customersSnap.forEach(doc => { if (doc.data().purchases > 1) loyalCount++; });

      setMetrics({
        revenue: totalRevenue, profit: totalProfit, itemsSold: totalItemsSold,
        customersCount: customersSnap.size, topProducts: topProductsArray, 
        loyalCustomersPercent: customersSnap.size > 0 ? (loyalCount / customersSnap.size) * 100 : 0
      });
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  return { metrics, loading, fetchMetrics };
};
