import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCatalog = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // SEU UID AQUI:
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  // 1. Buscar Produtos
  const fetchProducts = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/products`));
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Adicionar Produto
  const addProduct = async (productData) => {
    if (!adminUid) return;
    await addDoc(collection(db, `admins/${adminUid}/products`), productData);
    await fetchProducts();
  };

  // 3. Atualizar Produto
  const updateProduct = async (productId, updatedData) => {
    if (!adminUid) return;
    await updateDoc(doc(db, `admins/${adminUid}/products`, productId), updatedData);
    await fetchProducts();
  };

  // 4. Deletar Produto
  const deleteProduct = async (productId) => {
    if (!adminUid) return;
    await deleteDoc(doc(db, `admins/${adminUid}/products`, productId));
    await fetchProducts();
  };

  return { products, loading, fetchProducts, addProduct, updateProduct, deleteProduct };
};
