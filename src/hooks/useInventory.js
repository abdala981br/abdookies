import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useInventory = () => {
  const [ingredients, setIngredients] = useState([]);
  const [baseRecipes, setBaseRecipes] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]);
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchInventory = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const ingSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));
      setIngredients(ingSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      const recipeSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      setBaseRecipes(recipeSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      if (calSnap.exists()) setBlockedDates(calSnap.data().blockedDates || []);
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  const saveIngredient = async (id, data) => {
    if (!adminUid) return;
    if (id) await updateDoc(doc(db, `admins/${adminUid}/ingredients`, id), data);
    else await addDoc(collection(db, `admins/${adminUid}/ingredients`), data);
    await fetchInventory();
  };

  const deleteIngredient = async (id) => {
    if (adminUid) {
      await deleteDoc(doc(db, `admins/${adminUid}/ingredients`, id));
      await fetchInventory();
    }
  };

  const saveBaseRecipe = async (id, data) => {
    if (!adminUid) return;
    if (id) await updateDoc(doc(db, `admins/${adminUid}/baseRecipes`, id), data);
    else await addDoc(collection(db, `admins/${adminUid}/baseRecipes`), data);
    await fetchInventory();
  };

  const calculateRecipeCost = (recipeItems) => {
    if (!recipeItems) return 0;
    let totalCost = 0;
    
    recipeItems.forEach(req => {
      if (req.type === 'ingredient') {
        const dbIng = ingredients.find(i => i.id === req.id);
        if (dbIng) {
          const costPerUnit = dbIng.packagePrice / dbIng.packageSize;
          let usageCost = costPerUnit * req.amount;
          if (dbIng.hasWaste) usageCost *= 1.02;
          totalCost += usageCost;
        }
      } else if (req.type === 'baseRecipe') {
        const parentRecipe = baseRecipes.find(r => r.id === req.id);
        if (parentRecipe && parentRecipe.yieldAmount > 0) {
          const parentCost = calculateRecipeCost(parentRecipe.ingredients); 
          const costPerGram = parentCost / parentRecipe.yieldAmount;
          totalCost += costPerGram * req.amount;
        }
      }
    });
    return totalCost;
  };

  // A MATEMÁTICA BRUTA DE DEDUÇÃO!
  // Em vez de passar a "receita base", a gente passa exatamente as alocações da calculadora pra descontar cookie a cookie.
  const deductIngredientsForBatch = async (productionDemandMap) => {
    if (!adminUid || !productionDemandMap) return false;

    try {
      const promises = [];
      
      // Passa por todos os ingredientes da demanda que a calculadora apontou e joga na lousa
      Object.keys(productionDemandMap).forEach(ingId => {
        const requiredGrams = productionDemandMap[ingId];
        const dbIng = ingredients.find(i => i.id === ingId);
        
        if (dbIng) {
          const newStock = Math.max(0, (dbIng.currentStock || 0) - requiredGrams);
          promises.push(updateDoc(doc(db, `admins/${adminUid}/ingredients`, dbIng.id), { currentStock: newStock }));
        }
      });

      await Promise.all(promises);
      await fetchInventory();
      return true;
    } catch (error) { 
      console.error(error);
      return false; 
    }
  };

  const toggleBlockedDate = async (dateStr) => {
    if (!adminUid) return;
    let newBlocked = [...blockedDates];
    if (newBlocked.includes(dateStr)) newBlocked = newBlocked.filter(d => d !== dateStr);
    else newBlocked.push(dateStr);
    await setDoc(doc(db, `admins/${adminUid}/config`, 'calendar'), { blockedDates: newBlocked }, { merge: true });
    await fetchInventory();
  };

  return {
    ingredients, baseRecipes, blockedDates, loading, fetchInventory, 
    saveIngredient, deleteIngredient, saveBaseRecipe, calculateRecipeCost,
    deductIngredientsForBatch, toggleBlockedDate
  };
};
