import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useInventory = () => {
  const [ingredients, setIngredients] = useState([]);
  const [baseRecipes, setBaseRecipes] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]); // NOVO: Feriados/Folgas
  const [loading, setLoading] = useState(false);

  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; // <-- SUA CHAVE DE SEMPRE

  // 1. Busca Tudo (Insumos, Receitas e Datas Bloqueadas)
  const fetchInventory = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const ingSnap = await getDocs(collection(db, `admins/${adminUid}/ingredients`));
      setIngredients(ingSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      const recipeSnap = await getDocs(collection(db, `admins/${adminUid}/baseRecipes`));
      setBaseRecipes(recipeSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Puxa o calendário bloqueado (fica num documento fixo)
      const calSnap = await getDoc(doc(db, `admins/${adminUid}/config`, 'calendar'));
      if (calSnap.exists()) setBlockedDates(calSnap.data().blockedDates || []);
    } catch (error) { console.error("Erro no estoque:", error); } 
    finally { setLoading(false); }
  }, []);

  // 2. CRUD Ingredientes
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

  // 3. CRUD Receitas Base
  const saveBaseRecipe = async (id, data) => {
    if (!adminUid) return;
    if (id) await updateDoc(doc(db, `admins/${adminUid}/baseRecipes`, id), data);
    else await addDoc(collection(db, `admins/${adminUid}/baseRecipes`), data);
    await fetchInventory();
  };

  const calculateRecipeCost = (recipeIngredients) => {
    let totalCost = 0;
    recipeIngredients.forEach(req => {
      const dbIng = ingredients.find(i => i.id === req.ingredientId);
      if (dbIng) {
        const costPerUnit = dbIng.packagePrice / dbIng.packageSize;
        let usageCost = costPerUnit * req.amount;
        if (dbIng.hasWaste) usageCost *= 1.02;
        totalCost += usageCost;
      }
    });
    return totalCost;
  };

  // 4. MATEMÁTICA DO SIMULADOR E BAIXA NO ESTOQUE
  const deductIngredientsForBatch = async (recipeId, multiplier) => {
    if (!adminUid) return false;
    const recipe = baseRecipes.find(r => r.id === recipeId);
    if (!recipe) return false;

    try {
      const promises = recipe.ingredients.map(req => {
        const dbIng = ingredients.find(i => i.id === req.ingredientId);
        if (dbIng) {
          const amountUsed = req.amount * multiplier;
          // Subtrai do estoque atual o quanto a receita mandou
          const newStock = Math.max(0, (dbIng.currentStock || 0) - amountUsed);
          return updateDoc(doc(db, `admins/${adminUid}/ingredients`, dbIng.id), { currentStock: newStock });
        }
        return Promise.resolve();
      });
      await Promise.all(promises);
      await fetchInventory(); // Atualiza a tela
      return true;
    } catch (error) { return false; }
  };

  // 5. Salva Datas Bloqueadas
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
