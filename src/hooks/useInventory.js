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

  // CÁLCULO DE CUSTO RECURSIVO (Lê ingredientes e outras massas)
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
          const parentCost = calculateRecipeCost(parentRecipe.ingredients); // Chama ela mesma!
          const costPerGram = parentCost / parentRecipe.yieldAmount;
          totalCost += costPerGram * req.amount;
        }
      }
    });
    return totalCost;
  };

  // BAIXA RECURSIVA DO ESTOQUE
  const deductIngredientsForBatch = async (recipeItems, multiplier) => {
    if (!adminUid || !recipeItems) return false;

    try {
      const promises = [];
      
      const processItems = (items, mult) => {
        items.forEach(req => {
          if (req.type === 'ingredient') {
            const dbIng = ingredients.find(i => i.id === req.id);
            if (dbIng) {
              const amountUsed = req.amount * mult;
              const newStock = Math.max(0, (dbIng.currentStock || 0) - amountUsed);
              promises.push(updateDoc(doc(db, `admins/${adminUid}/ingredients`, dbIng.id), { currentStock: newStock }));
            }
          } else if (req.type === 'baseRecipe') {
            const parentRecipe = baseRecipes.find(r => r.id === req.id);
            if (parentRecipe) {
              const parentMult = (req.amount * mult) / parentRecipe.yieldAmount;
              processItems(parentRecipe.ingredients, parentMult); // Entra na massa mãe e baixa os insumos dela
            }
          }
        });
      };

      processItems(recipeItems, multiplier);
      await Promise.all(promises);
      await fetchInventory();
      return true;
    } catch (error) { return false; }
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
