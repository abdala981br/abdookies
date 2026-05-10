import React, { useEffect, useState } from 'react';
import { Lightbulb, MessageSquare, Package, ArrowUpCircle, Trash2, Merge, Star, Quote, Users } from 'lucide-react';
import { useIdeas } from '../../hooks/useIdeas';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

export const Ideas = () => {
  const { ideas, loading, fetchIdeas, upvoteIdea, deleteIdea, mergeIdeas } = useIdeas();
  const [activeTab, setActiveTab] = useState('sabor');
  
  // ESTADOS DO MERGE DE IDEIAS
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [sourceIdea, setSourceIdea] = useState(null); 
  const [targetIdeaId, setTargetIdeaId] = useState(''); 

  // ESTADOS DA GAVETA DE AUTORES
  const [isAuthorsModalOpen, setIsAuthorsModalOpen] = useState(false);
  const [viewingAuthors, setViewingAuthors] = useState([]);
  const [viewingIdeaText, setViewingIdeaText] = useState('');

  useEffect(() => { fetchIdeas(); }, [fetchIdeas]);

  const filteredIdeas = ideas.filter(i => i.type === activeTab);

  const handleMergeSubmit = async (e) => {
    e.preventDefault();
    if (!targetIdeaId) return alert("Selecione a ideia principal!");
    if (sourceIdea.id === targetIdeaId) return alert("Você não pode mesclar a ideia com ela mesma!");

    await mergeIdeas(sourceIdea, targetIdeaId);
    setIsMergeModalOpen(false);
    setSourceIdea(null);
  };

  const openMergeModal = (idea) => {
    setSourceIdea(idea);
    setTargetIdeaId('');
    setIsMergeModalOpen(true);
  };

  const openAuthorsModal = (idea) => {
    const authorsList = idea.name ? idea.name.split(', ') : ['Anônimo'];
    setViewingAuthors(authorsList);
    setViewingIdeaText(idea.text);
    setIsAuthorsModalOpen(true);
  };

  const getIcon = (type) => {
    if (type === 'sabor') return <Lightbulb className="text-yellow-500" />;
    if (type === 'produto') return <Package className="text-brand-dark" />;
    return <MessageSquare className="text-blue-500" />;
  };

  // FUNÇÃO AUXILIAR PARA FORMATAR NOMES
  const formatAuthors = (nameString) => {
    if (!nameString) return { mainAuthor: 'Anônimo', extraCount: 0 };
    const authors = nameString.split(', ');
    return { mainAuthor: authors[0], extraCount: authors.length - 1 };
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
          <Lightbulb /> Central de Comunidade
        </h1>
        <p className="text-sm text-gray-500">Agrupe ideias parecidas e acompanhe os feedbacks autorizados.</p>
      </div>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto pb-1">
        <button onClick={() => setActiveTab('sabor')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'sabor' ? 'text-yellow-600 border-b-2 border-yellow-600' : 'text-gray-500'}`}><Lightbulb size={18} /> Sabores</button>
        <button onClick={() => setActiveTab('produto')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'produto' ? 'text-brand-dark border-b-2 border-brand-dark' : 'text-gray-500'}`}><Package size={18} /> Produtos & Embalagens</button>
        <button onClick={() => setActiveTab('feedback')} className={`px-4 py-2 font-bold flex items-center gap-2 whitespace-nowrap ${activeTab === 'feedback' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}><MessageSquare size={18} /> Feedbacks & Avaliações</button>
      </div>

      {loading ? <p className="text-gray-500 animate-pulse">Carregando comunidade...</p> : filteredIdeas.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl shadow-sm">
          <MessageSquare size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-bold text-gray-700 dark:text-gray-200">Nenhum registro nesta categoria.</h2>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIdeas.map(idea => {
            const { mainAuthor, extraCount } = formatAuthors(idea.name);
            
            return (
              <Card key={idea.id} className="flex flex-col relative pt-8 border-t-0 shadow-md">
                <div className={`absolute top-0 left-0 w-full h-2 rounded-t-xl ${activeTab === 'sabor' ? 'bg-yellow-400' : activeTab === 'produto' ? 'bg-brand' : 'bg-blue-500'}`} />
                
                <div className="flex items-start justify-between mb-4">
                  
                  {/* OS NOMES DOS AUTORES FORMATADOS COM GAVETA */}
                  <div className="flex flex-wrap gap-1 items-center max-w-[70%]">
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 font-bold bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full">
                      {getIcon(idea.type)}
                      <span className="truncate max-w-[100px]" title={mainAuthor}>{mainAuthor}</span>
                    </div>
                    {extraCount > 0 && (
                      <button onClick={() => openAuthorsModal(idea)} className="bg-brand/20 text-brand-dark text-[10px] font-black px-2 py-1 rounded-full hover:bg-brand hover:text-yellow-900 transition-colors">
                        +{extraCount}
                      </button>
                    )}
                  </div>
                  
                  {activeTab !== 'feedback' ? (
                    <div className="flex flex-col items-center bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-lg border dark:border-gray-700 shrink-0">
                      <span className="text-lg font-black text-brand-dark">{idea.upvotes || 1}</span>
                      <span className="text-[10px] text-gray-500 uppercase">Votos</span>
                    </div>
                  ) : (
                    idea.canPublish && <span className="bg-green-100 text-green-700 text-[10px] px-2 py-1 rounded font-bold uppercase flex items-center gap-1 shrink-0"><Star size={12}/> Autorizado</span>
                  )}
                </div>

                {activeTab === 'feedback' ? (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl mb-4 flex-1 border border-blue-100 dark:border-blue-800/50">
                    <Quote size={20} className="text-blue-300 dark:text-blue-700 mb-2"/>
                    <p className="text-gray-800 dark:text-gray-200 font-medium italic">"{idea.text}"</p>
                  </div>
                ) : (
                  <p className="text-gray-800 dark:text-white text-lg font-bold mb-4 flex-1">"{idea.text}"</p>
                )}
                
                <div className="flex gap-2 mt-auto border-t border-gray-100 dark:border-gray-800 pt-4">
                  {activeTab !== 'feedback' && (
                    <>
                      <button onClick={() => upvoteIdea(idea.id)} className="flex-1 flex items-center justify-center gap-1 bg-brand/20 hover:bg-brand/30 text-brand-dark font-bold py-2 rounded-lg transition text-sm">
                        <ArrowUpCircle size={16} /> +1 Voto
                      </button>
                      <button onClick={() => openMergeModal(idea)} className="p-2 bg-gray-100 dark:bg-gray-800 text-gray-600 hover:text-brand-dark rounded-lg transition" title="Juntar com ideia similar">
                        <Merge size={18} />
                      </button>
                    </>
                  )}
                  <button onClick={() => deleteIdea(idea.id)} className={`p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition ${activeTab === 'feedback' ? 'w-full flex justify-center items-center gap-2' : ''}`}>
                    <Trash2 size={18} /> {activeTab === 'feedback' ? 'Excluir Feedback' : ''}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* MODAL DE MESCLAR IDEIAS */}
      <Modal isOpen={isMergeModalOpen} onClose={() => setIsMergeModalOpen(false)} title="Agrupar Ideias">
        <form onSubmit={handleMergeSubmit} className="flex flex-col gap-4">
          <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
            <p className="text-sm font-bold text-gray-500 mb-1">A ideia que será absorvida (apagada):</p>
            <p className="text-gray-900 dark:text-white font-medium italic mb-2">"{sourceIdea?.text}"</p>
            <p className="text-xs text-brand-dark font-bold">Autoria de: {sourceIdea?.name}</p>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Escolha a ideia principal:</label>
            <select required className="p-3 border rounded-lg bg-white dark:bg-gray-900 text-gray-800 dark:text-white outline-none" value={targetIdeaId} onChange={e => setTargetIdeaId(e.target.value)}>
              <option value="">Selecione a ideia equivalente...</option>
              {filteredIdeas.filter(i => i.id !== sourceIdea?.id).map(i => (
                <option key={i.id} value={i.id}>"{i.text.substring(0, 50)}..." (Por: {i.name})</option>
              ))}
            </select>
          </div>
          <Button type="submit" className="mt-4 bg-brand hover:bg-brand-dark text-yellow-950 hover:text-white">
            <Merge size={18} className="mr-2"/> Transferir Votos e Nomes
          </Button>
        </form>
      </Modal>

      {/* MODAL GAVETA DE AUTORES (HALL DA FAMA) */}
      <Modal isOpen={isAuthorsModalOpen} onClose={() => setIsAuthorsModalOpen(false)} title="Comunidade que Apoia">
        <div className="flex flex-col gap-4">
          <div className="bg-brand/10 p-4 rounded-xl border border-brand/20">
            <p className="text-brand-dark font-bold italic">"{viewingIdeaText}"</p>
          </div>
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mt-2 flex items-center gap-2"><Users size={16}/> Apoiadores desta Ideia ({viewingAuthors.length}):</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-2">
            {viewingAuthors.map((author, idx) => (
              <div key={idx} className="bg-gray-100 dark:bg-gray-800 p-2 rounded-lg text-sm font-bold text-gray-700 dark:text-gray-300 text-center truncate">
                {author}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
