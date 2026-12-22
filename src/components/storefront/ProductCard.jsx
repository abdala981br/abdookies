import React, { useMemo } from 'react';
import { Plus, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { useCartStore } from '../../hooks/useCartStore';

const CUTE_PHRASES = [
    "Em breve uma foto de dar água na boca...",
  "Imagina um cookie perfeito. É esse aqui!",
  "Ainda sem foto, mas juro que sou delicioso.",
  "Preparando a minha melhor pose pra foto...",
  "Tão gostoso que não deu tempo de fotografar!",
  "Beleza interior (e muito recheio) é o que conta.",
  "Feche os olhos e sinta o cheirinho de forno...",
  "O fotógrafo comeu antes de tirar a foto.",
  "Tirando um cochilo na assadeira, volto logo!",
  "Uma surpresa deliciosa te aguarda aqui...",
  "Cookie assando... Câmera aguardando...",
  "Sou tímido pras câmeras, mas perfeito pro paladar.",
  "Estou no forno ficando bronzeado pra você.",
  "O ingrediente secreto é o carinho (e a manteiga).",
  "Escondidinho na massa, mas pronto pra brilhar.",
  "Se cookie bom não precisasse de foto, eu seria a prova.",
  "Crocante por fora, misterioso por dentro.",
  "Minha foto atrasou, mas a minha fornada tá no ponto!",
  "Aperte o '+' e deixe eu fazer seu dia mais doce.",
  "Dica: Esse sabor não costuma durar muito tempo...",
  "Coma com os olhos fechados. Sabor incrível.",
  "Aguardando a luz perfeita pra mostrar meu recheio.",
  "Quentinho, macio e (temporariamente) invisível.",
  "Fui devorado na sessão de fotos. Ops!",
  "A foto sumiu, mas o sabor inesquecível continua aqui.",
  "Pense numa mordida dos sonhos. Pensou? Sou eu.",
  "Eu posso não ter foto, mas tenho seu coração.",
  "Sessão de fotos? Preferi ficar na cozinha perfumando o ar.",
  "O mistério aumenta o sabor. Pode confiar!",
  "Sou como um abraço em forma de massa de cookie."
];

export const ProductCard = ({ product }) => {
  const { addItem } = useCartStore();

  const randomPhrase = useMemo(() => {
    const seed = Math.floor(Math.random() * CUTE_PHRASES.length);
    const hash = product.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return CUTE_PHRASES[(hash + seed) % CUTE_PHRASES.length];
  }, [product.id]);

  return (
    <div className={`flex flex-col h-full overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm transition-all ${product.isSoldOut ? 'opacity-80' : 'hover:shadow-md'}`}>
      
      <div className="h-44 w-full flex items-center justify-center p-4 relative">
        {/* SELO DE ESGOTADO EM CIMA DA IMAGEM */}
        {product.isSoldOut && (
          <div className="absolute inset-0 z-10 bg-gray-900/60 backdrop-blur-[2px] flex items-center justify-center rounded-t-2xl">
            <div className="bg-white text-gray-900 font-black px-4 py-2 rounded-lg transform -rotate-12 flex items-center gap-2">
              <AlertCircle size={18}/> Indisponível
            </div>
          </div>
        )}

        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover rounded-xl" />
        ) : (
          <div className="w-full h-full border-2 border-dashed border-brand/30 dark:border-gray-700 bg-brand-light/10 dark:bg-gray-800/50 rounded-xl flex flex-col items-center justify-center p-4 text-center">
            <ImageIcon size={24} className="text-brand-dark/50 dark:text-gray-500 mb-2" />
            <p className="font-bold text-brand-dark/60 dark:text-brand-light/50 italic text-sm">
              {randomPhrase}
            </p>
          </div>
        )}
      </div>
      
      <div className="px-6 pb-6 pt-2 flex flex-col flex-1">
        <h3 className="font-black text-xl text-gray-800 dark:text-white leading-tight">{product.name}</h3>
        
        <div className="bg-gray-50 dark:bg-gray-800/40 p-3 rounded-xl mt-3 mb-6 flex-1 border border-gray-100 dark:border-gray-800/50">
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {product.description}
          </p>
        </div>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-2xl font-black text-brand-dark dark:text-brand-light">
            R$ {Number(product.price).toFixed(2).replace('.', ',')}
          </span>
          
          {/* BOTÃO TRAVADO SE ESTIVER ESGOTADO */}
          {product.isSoldOut ? (
            <button disabled className="!p-3 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed">
              <Plus size={24} />
            </button>
          ) : (
            <Button 
              onClick={() => addItem(product)} 
              className="!p-3 rounded-full bg-brand hover:bg-brand-dark text-brand-dark hover:text-white shadow-lg transition-transform hover:scale-105"
              aria-label="Adicionar ao carrinho"
            >
              <Plus size={24} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
