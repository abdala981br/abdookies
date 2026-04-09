import { useState, useCallback } from 'react';
import { collection, getDocs, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useInventory = (adminUid) => {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(false);

  // Busca o estoque atual
  const fetchInventory = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const ref = collection(db, `admins/${adminUid}/ingredients`);
      const snapshot = await getDocs(ref);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setIngredients(data);
    } catch (error) {
      console.error("Erro ao buscar estoque:", error);
    } finally {
      setLoading(false);
    }
  }, [adminUid]);

  // Calcula o custo de 1 receita base
  const calculateBaseRecipeCost = (currentIngredients, applyWasteTax = false) => {
    let totalCost = 0;
    currentIngredients.forEach(ing => {
      // Cálculo: (Preço do pacote / Tamanho do pacote) * Quantidade usada na receita
      const costPerUnit = ing.packagePrice / ing.packageSize;
      const usageCost = costPerUnit * ing.usagePerRecipe;
      totalCost += usageCost;
    });

    // Taxa de quebra/desperdício (ex: 2%)
    if (applyWasteTax) totalCost = totalCost * 1.02;
    
    return totalCost;
  };

  // Simulador de Produção e Gerador de Lista de Compras
  const simulateProduction = (batchesToProduce) => {
    const shoppingList = [];
    let totalMarketCost = 0;

    ingredients.forEach(ing => {
      const totalNeeded = ing.usagePerRecipe * batchesToProduce;
      const deficit = totalNeeded - ing.currentStock;

      if (deficit > 0) {
        // Quantos pacotes inteiros preciso comprar para cobrir o déficit?
        const packagesToBuy = Math.ceil(deficit / ing.packageSize);
        const cost = packagesToBuy * ing.packagePrice;
        
        shoppingList.push({
          name: ing.name,
          packagesToBuy,
          cost
        });
        totalMarketCost += cost;
      }
    });

    return { shoppingList, totalMarketCost };
  };

  // Atualiza estoque manualmente ou deduz após produção
  const updateStock = async (ingredientId, newStockQuantity) => {
    try {
      const ingRef = doc(db, `admins/${adminUid}/ingredients`, ingredientId);
      await updateDoc(ingRef, { currentStock: newStockQuantity });
      await fetchInventory(); // recarrega após atualizar
    } catch (error) {
      console.error("Erro ao atualizar estoque:", error);
    }
  };

  return {
    ingredients,
    loading,
    fetchInventory,
    calculateBaseRecipeCost,
    simulateProduction,
    updateStock
  };
};
