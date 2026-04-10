import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useInventory = () => {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => auth.currentUser?.uid;

  // Buscar no Estoque
  const fetchInventory = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/ingredients`));
      setIngredients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar estoque:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // CRUD
  const addIngredient = async (data) => {
    const uid = getAdminUid();
    if (uid) {
      await addDoc(collection(db, `admins/${uid}/ingredients`), data);
      await fetchInventory();
    }
  };

  const updateIngredient = async (id, data) => {
    const uid = getAdminUid();
    if (uid) {
      await updateDoc(doc(db, `admins/${uid}/ingredients`, id), data);
      await fetchInventory();
    }
  };

  const deleteIngredient = async (id) => {
    const uid = getAdminUid();
    if (uid) {
      await deleteDoc(doc(db, `admins/${uid}/ingredients`, id));
      await fetchInventory();
    }
  };

  // Cálculos Mágicos
  const calculateBaseRecipeCost = (applyWasteTax = false) => {
    let totalCost = 0;
    ingredients.forEach(ing => {
      const costPerUnit = ing.packagePrice / ing.packageSize;
      const usageCost = costPerUnit * ing.usagePerRecipe;
      totalCost += usageCost;
    });
    return applyWasteTax ? totalCost * 1.02 : totalCost;
  };

  const simulateProduction = (batchesToProduce) => {
    const shoppingList = [];
    let totalMarketCost = 0;

    ingredients.forEach(ing => {
      const totalNeeded = ing.usagePerRecipe * batchesToProduce;
      const deficit = totalNeeded - (ing.currentStock || 0);

      if (deficit > 0) {
        const packagesToBuy = Math.ceil(deficit / ing.packageSize);
        const cost = packagesToBuy * ing.packagePrice;
        shoppingList.push({ name: ing.name, packagesToBuy, cost });
        totalMarketCost += cost;
      }
    });

    return { shoppingList, totalMarketCost };
  };

  return {
    ingredients, loading, fetchInventory, addIngredient, updateIngredient, deleteIngredient,
    calculateBaseRecipeCost, simulateProduction
  };
};
