import { useState, useCallback } from 'react';
import { collection, getDocs, deleteDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useIdeas = () => {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAdminUid = () => auth.currentUser?.uid;

  const fetchIdeas = useCallback(async () => {
    const uid = getAdminUid();
    if (!uid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${uid}/ideas`));
      // Ordena por quantidade de votos
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.upvotes - a.upvotes);
      setIdeas(data);
    } catch (error) {
      console.error("Erro ao buscar ideias:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const upvoteIdea = async (id) => {
    const uid = getAdminUid();
    if (!uid) return;
    await updateDoc(doc(db, `admins/${uid}/ideas`, id), { upvotes: increment(1) });
    await fetchIdeas();
  };

  const deleteIdea = async (id) => {
    const uid = getAdminUid();
    if (!uid) return;
    if(window.confirm("Excluir esta ideia/feedback?")) {
      await deleteDoc(doc(db, `admins/${uid}/ideas`, id));
      await fetchIdeas();
    }
  };

  return { ideas, loading, fetchIdeas, upvoteIdea, deleteIdea };
};
