import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useInventory = () => {
  const [ingredients, setIngredients] = useState([]);
  const [baseRecipes, setBaseRecipes] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => auth.currentUser?.uid;

  // Busca Ingredientes e Receitas Base
  const fetchInventory = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      const ingSnap = await getDocs(collection(db, `admins/${uid}/ingredients`));
      setIngredients(ingSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      const recipeSnap = await getDocs(collection(db, `admins/${uid}/baseRecipes`));
      setBaseRecipes(recipeSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar estoque:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // CRUD Ingredientes
  const saveIngredient = async (id, data) => {
    const uid = getAdminUid();
    if (!uid) return;
    if (id) await updateDoc(doc(db, `admins/${uid}/ingredients`, id), data);
    else await addDoc(collection(db, `admins/${uid}/ingredients`), data);
    await fetchInventory();
  };

  const deleteIngredient = async (id) => {
    const uid = getAdminUid();
    if (uid) {
      await deleteDoc(doc(db, `admins/${uid}/ingredients`, id));
      await fetchInventory();
    }
  };

  // CRUD Receitas Base
  const saveBaseRecipe = async (id, data) => {
    const uid = getAdminUid();
    if (!uid) return;
    if (id) await updateDoc(doc(db, `admins/${uid}/baseRecipes`, id), data);
    else await addDoc(collection(db, `admins/${uid}/baseRecipes`), data);
    await fetchInventory();
  };

  // Calcula o Custo da Receita Base em tempo real
  const calculateRecipeCost = (recipeIngredients) => {
    let totalCost = 0;
    recipeIngredients.forEach(req => {
      const dbIng = ingredients.find(i => i.id === req.ingredientId);
      if (dbIng) {
        const costPerUnit = dbIng.packagePrice / dbIng.packageSize;
        let usageCost = costPerUnit * req.amount;
        if (dbIng.hasWaste) usageCost *= 1.02; // +2% desperdício se ativo
        totalCost += usageCost;
      }
    });
    return totalCost;
  };

  return {
    ingredients, baseRecipes, loading, fetchInventory, 
    saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost
  };
};
