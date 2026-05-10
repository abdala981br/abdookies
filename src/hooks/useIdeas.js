import { useState, useCallback } from 'react';
import { collection, getDocs, deleteDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { db, auth } from '../services/firebase';

export const useIdeas = () => {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(false);

  // SUA CHAVE AQUI
  const adminUid = "t10jLgBCkvTn2AtimF3hEWc5lLw1";

  const fetchIdeas = useCallback(async () => {
    if (!adminUid) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, `admins/${adminUid}/ideas`));
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.upvotes - a.upvotes);
      setIdeas(data);
    } catch (error) { console.error("Erro ao buscar ideias:", error); } 
    finally { setLoading(false); }
  }, []);

  const upvoteIdea = async (id) => {
    if (!adminUid) return;
    await updateDoc(doc(db, `admins/${adminUid}/ideas`, id), { upvotes: increment(1) });
    await fetchIdeas();
  };

  const deleteIdea = async (id, askConfirm = true) => {
    if (!adminUid) return;
    if(askConfirm && !window.confirm("Excluir esta ideia/feedback?")) return;
    
    await deleteDoc(doc(db, `admins/${adminUid}/ideas`, id));
    await fetchIdeas();
  };

  // NOVA FUNÇÃO: FUNDIR DUAS IDEIAS (SOMAR NOMES E VOTOS)
  const mergeIdeas = async (sourceIdea, targetIdeaId) => {
    if (!adminUid) return;
    try {
      const targetIdea = ideas.find(i => i.id === targetIdeaId);
      if (!targetIdea) return;

      // Junta os nomes dos autores (sem repetir se for a mesma pessoa)
      const targetAuthors = targetIdea.name ? targetIdea.name.split(', ') : ['Anônimo'];
      const sourceAuthor = sourceIdea.name || 'Anônimo';
      
      let newAuthors = [...targetAuthors];
      if (!newAuthors.includes(sourceAuthor) && sourceAuthor !== 'Anônimo') {
        newAuthors.push(sourceAuthor);
      }

      // Soma os votos e atualiza a lista de nomes
      const newUpvotes = (targetIdea.upvotes || 1) + (sourceIdea.upvotes || 1);
      const newNameString = newAuthors.join(', ');

      // Atualiza a ideia Principal (Sobrevivente)
      await updateDoc(doc(db, `admins/${adminUid}/ideas`, targetIdeaId), { 
        upvotes: newUpvotes,
        name: newNameString
      });

      // Deleta a ideia secundária (O silêncio do false significa que não vai pedir confirmação pro usuário)
      await deleteIdea(sourceIdea.id, false);
      
    } catch (error) {
      console.error("Erro ao mesclar ideias:", error);
    }
  };

  return { ideas, loading, fetchIdeas, upvoteIdea, deleteIdea, mergeIdeas };
};
