import { useState, useCallback } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const useCMS = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(false);
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  // Busca os Banners do Banco de Dados
  const fetchBanners = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/banners`));
      setBanners(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => a.order - b.order));
    } catch (error) { console.error("Erro ao buscar banners:", error); } 
    finally { setLoading(false); }
  }, []);

  const saveBanner = async (id, data) => {
    if (!adminUid) return;
    if (id) await updateDoc(doc(db, `admins/${adminUid}/banners`, id), data);
    else await addDoc(collection(db, `admins/${adminUid}/banners`), { ...data, order: banners.length + 1 });
    await fetchBanners();
  };

  const deleteBanner = async (id) => {
    if (!adminUid) return;
    if(window.confirm("Remover este banner do ar?")) {
      await deleteDoc(doc(db, `admins/${adminUid}/banners`, id));
      await fetchBanners();
    }
  };

  const toggleBannerVisibility = async (id, currentStatus) => {
    if (!adminUid) return;
    await updateDoc(doc(db, `admins/${adminUid}/banners`, id), { visible: !currentStatus });
    await fetchBanners();
  };

  // UPLOAD FAKE (Base64) - Vamos salvar as imagens direto no Firebase Database como String pra não precisar do Firebase Storage agora
  const processImageUpload = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result); // Retorna a imagem em código
      reader.onerror = error => reject(error);
    });
  };

  return { banners, loading, fetchBanners, saveBanner, deleteBanner, toggleBannerVisibility, processImageUpload };
};
