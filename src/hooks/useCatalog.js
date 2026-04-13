import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCatalog = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // SEU UID AQUI:
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  const fetchProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/products`));
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  }, []);

  const addProduct = async (productData) => {
    if (!adminUid) return;
    // Todo produto novo começa com 0 estoque
    await addDoc(collection(db, `admins/${adminUid}/products`), { ...productData, stock: 0, nextBatchDate: '' });
    await fetchProducts();
  };

  const updateProduct = async (productId, updatedData) => {
    if (!adminUid) return;
    await updateDoc(doc(db, `admins/${adminUid}/products`, productId), updatedData);
    await fetchProducts();
  };

  const deleteProduct = async (productId) => {
    if (!adminUid) return;
    await deleteDoc(doc(db, `admins/${adminUid}/products`, productId));
    await fetchProducts();
  };

  // NOVA FUNÇÃO: Atualizar Estoque em Massa (Vindo da Calculadora)
  const batchUpdateStock = async (updates) => {
    if (!adminUid) return;
    try {
      const promises = updates.map(upd => {
        const prodRef = doc(db, `admins/${adminUid}/products`, upd.productId);
        // Atualiza a quantidade e a data disponível
        return updateDoc(prodRef, { 
          stock: upd.newStock, 
          nextBatchDate: upd.date 
        });
      });
      await Promise.all(promises);
      await fetchProducts();
      return true;
    } catch (error) {
      console.error("Erro ao lançar fornada:", error);
      return false;
    }
  };

  return { products, loading, fetchProducts, addProduct, updateProduct, deleteProduct, batchUpdateStock };
};
