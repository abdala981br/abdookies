import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, Edit, Trash2, Eye, EyeOff, Image as ImageIcon } from 'lucide-react';
import { useCMS } from '../../hooks/useCMS';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

export const Marketing = () => {
  const { banners, loading, fetchBanners, saveBanner, deleteBanner, toggleBannerVisibility, processImageUpload } = useCMS();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({ title: '', subtitle: '', imageUrl: '', link: '', visible: true, buttonText: '' });

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  const handleOpenModal = (banner = null) => {
    if (banner) { setFormData(banner); setEditingId(banner.id); } 
    else { setFormData({ title: '', subtitle: '', imageUrl: '', link: '', visible: true, buttonText: '' }); setEditingId(null); }
    setIsModalOpen(true);
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1000000) return alert("Imagem muito pesada! Escolha uma imagem de até 1MB para não travar o site.");
      const base64 = await processImageUpload(file);
      setFormData({ ...formData, imageUrl: base64 });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    await saveBanner(editingId, formData);
    setIsModalOpen(false);
    setIsSubmitting(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2"><Megaphone /> Marketing & Banners</h1>
          <p className="text-sm text-gray-500">Crie os banners que rodam no topo da loja.</p>
        </div>
        <Button onClick={() => handleOpenModal()}><Plus size={20} /> Novo Banner</Button>
      </div>

      {loading ? <p className="animate-pulse">Carregando campanhas...</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {banners.map(banner => (
            <Card key={banner.id} className={`flex flex-col overflow-hidden p-0 transition-all ${!banner.visible && 'opacity-60 grayscale'}`}>
              <div className="h-40 bg-gray-200 dark:bg-gray-800 relative flex items-center justify-center">
                {banner.imageUrl ? <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" /> : <ImageIcon className="text-gray-400" size={32}/>}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-4 text-white">
                  <h3 className="font-black text-xl">{banner.title}</h3>
                  <p className="text-sm">{banner.subtitle}</p>
                </div>
              </div>
              <div className="p-4 flex justify-between items-center bg-white dark:bg-gray-900">
                <span className="text-xs bg-brand/20 text-brand-dark px-2 py-1 rounded font-bold">Link: {banner.link || 'Nenhum'}</span>
                <div className="flex gap-2">
                  <button onClick={() => toggleBannerVisibility(banner.id, banner.visible)} className="p-2 text-gray-500">{banner.visible ? <Eye size={18}/> : <EyeOff size={18}/>}</button>
                  <button onClick={() => handleOpenModal(banner)} className="p-2 text-blue-500"><Edit size={18}/></button>
                  <button onClick={() => deleteBanner(banner.id)} className="p-2 text-red-500"><Trash2 size={18}/></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Banner" : "Novo Banner"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input required label="Título Principal" placeholder="Ex: Especial de Natal!" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          <Input label="Subtítulo" placeholder="Ex: Descubra o novo sabor de Chocotone" value={formData.subtitle} onChange={e => setFormData({...formData, subtitle: e.target.value})} />
          
          <div className="flex flex-col gap-1 border border-dashed border-brand/50 p-4 rounded-xl bg-brand/5">
            <label className="text-sm font-bold flex items-center gap-2"><ImageIcon size={16}/> Imagem do Banner (Opcional)</label>
            <input type="file" accept="image/*" onChange={handleImageChange} className="text-xs" />
            {formData.imageUrl && <div className="h-20 w-full rounded mt-2 bg-gray-200 overflow-hidden"><img src={formData.imageUrl} className="w-full h-full object-cover"/></div>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Texto do Botão" placeholder="Ex: Ver Detalhes" value={formData.buttonText} onChange={e => setFormData({...formData, buttonText: e.target.value})} />
            <Input label="Link da Página (Opcional)" placeholder="Ex: /natal" value={formData.link} onChange={e => setFormData({...formData, link: e.target.value})} />
          </div>
          <Button type="submit" className="mt-2" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar Banner'}</Button>
        </form>
      </Modal>
    </div>
  );
};
