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
            
            // O SEGREDO DO LUCRO REAL ESTÁ AQUI:
            let unitCost = productCostMap[item.name] || 0;
            
            // Trava de Segurança: Se o produto não tiver custo cadastrado, chuta 45% do valor da venda!
            if (unitCost === 0) {
              unitCost = itemPrice * 0.45;
            }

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
        
        // Se a venda teve Taxa de Entrega ou Desconto, nós abatemos a diferença do lucro total pra conta fechar perfeita
        const saleTotalItemsRevenue = sale.items?.reduce((acc, i) => acc + (i.price * i.quantity), 0) || 0;
        const discountOrFees = (sale.total || 0) - saleTotalItemsRevenue; 
        totalProfit += discountOrFees; // Adiciona os R$2 de entrega ou tira os R$5 de desconto do lucro líquido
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
