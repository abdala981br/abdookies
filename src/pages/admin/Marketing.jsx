import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, Edit, Trash2, Eye, EyeOff, Code, FileText } from 'lucide-react';
import { useCMS } from '../../hooks/useCMS';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Marketing = () => {
  const { banners, loading, fetchBanners, saveBanner, deleteBanner, toggleBannerVisibility } = useCMS();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // O NOVO MODELO DE BANNER (CMS DINÂMICO)
  const [formData, setFormData] = useState({ 
    slug: '', // ex: namorados
    visible: true, 
    bannerCode: '', // Tailwind/HTML pro banner da Home
    landingPageCode: '' // Markdown ou HTML pra página destino
  });

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  const handleOpenModal = (banner = null) => {
    if (banner) { setFormData(banner); setEditingId(banner.id); } 
    else { setFormData({ slug: '', visible: true, bannerCode: '', landingPageCode: '' }); setEditingId(null); }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.slug || !formData.bannerCode) return alert("O Slug e o Código do Banner são obrigatórios.");
    
    // Força o slug a ser um link válido (sem espaços)
    const cleanSlug = formData.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    
    setIsSubmitting(true);
    await saveBanner(editingId, { ...formData, slug: cleanSlug });
    setIsModalOpen(false);
    setIsSubmitting(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Megaphone /> Marketing Dinâmico</h1>
          <p className="text-sm text-gray-500">Crie banners animados com CSS e Landing Pages via código.</p>
        </div>
        <Button onClick={() => handleOpenModal()}><Plus size={20} /> Nova Campanha</Button>
      </div>

      {loading ? <p className="animate-pulse">Carregando campanhas...</p> : (
        <div className="grid grid-cols-1 gap-6">
          {banners.map(banner => (
            <Card key={banner.id} className={`flex flex-col overflow-hidden p-0 transition-all ${!banner.visible && 'opacity-60 grayscale'}`}>
              
              {/* O ADMIN RENDERIZA O CÓDIGO DO BANNER NA HORA PRA VOCÊ VER! */}
              <div 
                className="w-full min-h-[160px] relative cursor-pointer"
                dangerouslySetInnerHTML={{ __html: banner.bannerCode }}
              />
              
               <div className="p-4 flex justify-between items-center bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
                <a href={`/evento/${banner.slug}`} target="_blank" rel="noreferrer" className="text-xs bg-brand/20 text-brand-dark px-2 py-1 rounded font-bold hover:bg-brand transition-colors cursor-pointer">
                  Acessar: /evento/{banner.slug}
                </a>
                <div className="flex gap-2">
                  <button onClick={() => toggleBannerVisibility(banner.id, banner.visible)} className="p-2 text-gray-500 hover:text-brand">{banner.visible ? <Eye size={18}/> : <EyeOff size={18}/>}</button>
                  <button onClick={() => handleOpenModal(banner)} className="p-2 text-blue-500 hover:text-blue-700"><Edit size={18}/></button>
                  <button onClick={() => deleteBanner(banner.id)} className="p-2 text-red-500 hover:text-red-700"><Trash2 size={18}/></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Campanha" : "Nova Campanha"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Slug do Link (ex: namorados)" placeholder="namorados" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} />
          
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold flex items-center gap-2 text-brand-dark"><Code size={16}/> Design do Banner (Home)</label>
            <p className="text-[10px] text-gray-500">Cole aqui a `div` completa com o Tailwind CSS (Gradientes, Animações). Ao clicar, o cliente vai pra Landing Page.</p>
            <textarea required rows={6} className="p-3 border rounded-xl bg-gray-900 text-green-400 font-mono text-xs focus:ring-brand outline-none" value={formData.bannerCode} onChange={e => setFormData({...formData, bannerCode: e.target.value})} placeholder={`<div class="bg-gradient-to-r from-red-500 to-pink-500 w-full h-40 flex items-center justify-center text-white text-3xl font-black animate-pulse">Dia dos Namorados!</div>`} />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold flex items-center gap-2 text-blue-600"><FileText size={16}/> Conteúdo da Landing Page</label>
            <p className="text-[10px] text-gray-500">O conteúdo que aparece quando ele clica. Aceita HTML e Tailwind.</p>
            <textarea rows={8} className="p-3 border rounded-xl bg-gray-900 text-blue-300 font-mono text-xs focus:ring-brand outline-none" value={formData.landingPageCode} onChange={e => setFormData({...formData, landingPageCode: e.target.value})} placeholder={`<h1 class="text-4xl text-center text-red-500 mt-10">Kit Especial de Amor!</h1>\n<p class="text-center mt-4 text-gray-500">Garanta a sua caixa especial...</p>`} />
          </div>

          <Button type="submit" className="mt-2 h-12" disabled={isSubmitting}>{isSubmitting ? 'Injetando Código...' : 'Salvar Campanha'}</Button>
        </form>
      </Modal>
    </div>
  );
};
