import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useCartStore } from '../../hooks/useCartStore';

// Coleção gigante de 30 frases fofas e criativas!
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
  "Estou no forno ficando bronzeado pra você...",
  "O ingrediente secreto é o carinho (e a manteiga).",
  "Escondidinho na massa, mas pronto pra brilhar.",
  "Se cookie bom não precisasse de foto, eu seria a prova.",
  "Crocante por fora, misterioso por dentro.",
  "Minha foto atrasou, mas a minha fornada tá no ponto!",
  "Aperte o '+' e deixe eu fazer seu dia mais doce.",
  "Dica: Esse sabor não costuma durar muito tempo...",
  "Coma com os olhos fechados. O sabor é melhor que qualquer foto.",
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

  // Garante que a frase seja sorteada 1 vez por carregamento (Refresh da tela),
  // e diminui a chance de ter duas frases repetidas ao mesmo tempo na tela!
  const randomPhrase = useMemo(() => {
    // Mistura o ID do cookie com um número aleatório gerado na hora
    const seed = Math.floor(Math.random() * CUTE_PHRASES.length);
    const hash = product.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return CUTE_PHRASES[(hash + seed) % CUTE_PHRASES.length];
  }, [product.id]);

  return (
    <Card className="flex flex-col h-full overflow-hidden p-0 border-brand/20 dark:border-gray-800">
      {/* Imagem ou Frase Fofa */}
      <div className="h-40 bg-brand-light/30 dark:bg-gray-800 w-full flex items-center justify-center p-6 text-center">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <p className="font-bold text-yellow-900/60 dark:text-brand-light/50 italic text-sm">
            "{randomPhrase}"
          </p>
        )}
      </div>
      
      <div className="p-5 flex flex-col flex-1 bg-white dark:bg-gray-900">
        <h3 className="font-black text-xl text-gray-800 dark:text-white leading-tight">{product.name}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-6 flex-1 leading-relaxed">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-2xl font-black text-brand-dark dark:text-brand-light">
            R$ {Number(product.price).toFixed(2).replace('.', ',')}
          </span>
          <Button 
            onClick={() => addItem(product)} 
            className="!p-3 rounded-full bg-brand hover:bg-brand-dark text-yellow-950 hover:text-white shadow-lg transition-transform hover:scale-105"
            aria-label="Adicionar ao carrinho"
          >
            <Plus size={24} />
          </Button>
        </div>
      </div>
    </Card>
  );
};
