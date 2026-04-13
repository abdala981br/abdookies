import React, { useEffect } from 'react';
import { Lightbulb, MessageSquare, Package, ArrowUpCircle, Trash2 } from 'lucide-react';
import { useIdeas } from '../../hooks/useIdeas';
import { Card } from '../../components/ui/Card';

export const Ideas = () => {
  const { ideas, loading, fetchIdeas, upvoteIdea, deleteIdea } = useIdeas();

  useEffect(() => { fetchIdeas(); }, [fetchIdeas]);

  const getIcon = (type) => {
    if (type === 'sabor') return <Lightbulb className="text-yellow-500" />;
    if (type === 'produto') return <Package className="text-brand-dark" />;
    return <MessageSquare className="text-blue-500" />;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <Lightbulb /> Central de Ideias & Feedbacks
        </h1>
        <p className="text-sm text-gray-500">Veja o que sua comunidade está pedindo e junte votos!</p>
      </div>

      {loading ? <p>Carregando comunidade...</p> : ideas.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl shadow-sm">
          <MessageSquare size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200">Nenhuma ideia ainda</h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ideas.map(idea => (
            <Card key={idea.id} className="flex flex-col relative pt-8">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand to-brand-dark rounded-t-xl" />
              
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getIcon(idea.type)}
                  <span className="font-bold uppercase text-xs text-gray-500 tracking-wider">{idea.type}</span>
                </div>
                <div className="flex flex-col items-center bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-lg border dark:border-gray-700">
                  <span className="text-lg font-black text-brand-dark">{idea.upvotes || 1}</span>
                  <span className="text-[10px] text-gray-500 uppercase">Votos</span>
                </div>
              </div>

              <p className="text-gray-800 dark:text-gray-200 text-lg italic mb-4 flex-1">"{idea.text}"</p>
              
              <div className="text-sm text-gray-500 border-t pt-3 flex justify-between items-center">
                <span>Por: <strong>{idea.name || 'Anônimo'}</strong></span>
                {idea.canPublish && <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-1 rounded">Pode Publicar</span>}
              </div>

              <div className="flex gap-2 mt-4">
                <button onClick={() => upvoteIdea(idea.id)} className="flex-1 flex items-center justify-center gap-2 bg-brand/20 hover:bg-brand/30 text-brand-dark font-bold py-2 rounded-lg transition">
                  <ArrowUpCircle size={18} /> +1 Voto (Merge)
                </button>
                <button onClick={() => deleteIdea(idea.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition">
                  <Trash2 size={18} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
