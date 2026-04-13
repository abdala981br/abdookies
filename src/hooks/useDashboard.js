import { useState, useCallback } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useDashboard = () => {
  const [metrics, setMetrics] = useState({
    revenue: 0, profit: 0, itemsSold: 0, customersCount: 0, topProducts: [], loyalCustomersPercent: 0
  });
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchMetrics = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      // Puxa TODO o histórico e o catálogo para cruzar dados
      const salesSnap = await getDocs(collection(db, `admins/${adminUid}/sales`));
      const customersSnap = await getDocs(collection(db, `admins/${adminUid}/customers`));
      const productsSnap = await getDocs(collection(db, `admins/${adminUid}/products`));
      const recipesSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      const ingredientsSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));

      // 1. Mapeia os ingredientes para cálculo rápido
      const ingredientsMap = {};
      ingredientsSnap.forEach(doc => { ingredientsMap[doc.id] = doc.data(); });

      // 2. Calcula o custo de 1 grama de cada Receita Base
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
              if (ing.hasWaste) usageCost *= 1.02; // Desperdício
              totalCost += usageCost;
            }
          });
        }
        // Custo total / rendimento = custo de 1 grama
        recipeCostPerGram[doc.id] = recipe.yieldAmount > 0 ? (totalCost / recipe.yieldAmount) : 0;
      });

      // 3. Calcula o custo exato de cada Cookie (Produto Final)
      const productCostMap = {};
      productsSnap.forEach(doc => {
        const prod = doc.data();
        let prodCost = 0;
        // Se o produto tiver ingredientes próprios ou usar receitas base
        if (prod.recipeItems) {
          prod.recipeItems.forEach(item => {
            if (item.type === 'baseRecipe') {
              prodCost += (recipeCostPerGram[item.id] || 0) * item.amount;
            } else if (item.type === 'ingredient') {
              const ing = ingredientsMap[item.id];
              if (ing) {
                const costPerUnit = ing.packagePrice / ing.packageSize;
                let usageCost = costPerUnit * item.amount;
                if (ing.hasWaste) usageCost *= 1.02;
                prodCost += usageCost;
              }
            }
          });
        }
        productCostMap[prod.name] = prodCost;
      });

      // 4. Analisa as Vendas!
      let totalRevenue = 0;
      let totalItemsSold = 0;
      let totalProfit = 0;
      const productStats = {};

      salesSnap.forEach(doc => {
        const sale = doc.data();
        totalRevenue += sale.total || 0;
        if (sale.items) {
          sale.items.forEach(item => {
            const qty = Number(item.quantity) || 1;
            const itemPrice = Number(item.price) || 0;
            const itemRevenue = itemPrice * qty;
            
            // Aqui está a mágica! Ele pega o custo real. Se o custo for 0 (não preenchido), ele não afeta a conta.
            const unitCost = productCostMap[item.name] || 0;
            const itemCostTotal = unitCost * qty;
            const itemProfit = itemRevenue - itemCostTotal;

            totalItemsSold += qty;
            totalProfit += itemProfit;

            if (!productStats[item.name]) { productStats[item.name] = { name: item.name, units: 0, revenue: 0, profit: 0 }; }
            productStats[item.name].units += qty;
            productStats[item.name].revenue += itemRevenue;
            productStats[item.name].profit += itemProfit;
          });
        }
      });

      const topProductsArray = Object.values(productStats).sort((a, b) => b.profit - a.profit);

      let loyalCount = 0;
      customersSnap.forEach(doc => { if (doc.data().purchases > 1) loyalCount++; });
      const loyalPercent = customersSnap.size > 0 ? (loyalCount / customersSnap.size) * 100 : 0;

      setMetrics({
        revenue: totalRevenue, profit: totalProfit, itemsSold: totalItemsSold,
        customersCount: customersSnap.size, topProducts: topProductsArray, loyalCustomersPercent: loyalPercent
      });
    } catch (error) { console.error("Erro BI:", error); } 
    finally { setLoading(false); }
  }, []);

  return { metrics, loading, fetchMetrics };
};
