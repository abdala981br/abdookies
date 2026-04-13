import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useCatalog = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Puxa o UID do admin logado
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1"; 

  // 1. Buscar Produtos
  const fetchProducts = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/products`));
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(data);
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Adicionar Produto
  const addProduct = async (productData) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      await addDoc(collection(db, `admins/${uid}/products`), productData);
      await fetchProducts(); // Recarrega a lista
    } catch (error) {
      console.error("Erro ao adicionar:", error);
    }
  };

  // 3. Atualizar Produto (Editar ou Mudar Visibilidade)
  const updateProduct = async (productId, updatedData) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      const productRef = doc(db, `admins/${uid}/products`, productId);
      await updateDoc(productRef, updatedData);
      await fetchProducts();
    } catch (error) {
      console.error("Erro ao atualizar:", error);
    }
  };

  // 4. Deletar Produto
  const deleteProduct = async (productId) => {
    const uid = getAdminUid();
    if (!uid) return;
    try {
      await deleteDoc(doc(db, `admins/${uid}/products`, productId));
      await fetchProducts();
    } catch (error) {
      console.error("Erro ao deletar:", error);
    }
  };

  return { products, loading, fetchProducts, addProduct, updateProduct, deleteProduct };
};
