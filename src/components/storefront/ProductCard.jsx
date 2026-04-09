import React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useCartStore } from '../../hooks/useCartStore';

export const ProductCard = ({ product }) => {
  const { addItem } = useCartStore();

  return (
    <Card className="flex flex-col h-full overflow-hidden p-0">
      {/* Imagem do Produto Placeholder */}
      <div className="h-40 bg-gray-200 dark:bg-gray-700 w-full object-cover flex items-center justify-center">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <span className="text-4xl">🍪</span>
        )}
      </div>
      
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-bold text-lg text-gray-800 dark:text-white">{product.name}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4 flex-1">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between mt-auto">
          <span className="text-xl font-black text-brand-dark dark:text-brand-light">
            R$ {Number(product.price).toFixed(2).replace('.', ',')}
          </span>
          <Button 
            onClick={() => addItem(product)} 
            variant="primary" 
            className="!p-2 rounded-full"
            aria-label="Adicionar ao carrinho"
          >
            <Plus size={20} />
          </Button>
        </div>
      </div>
    </Card>
  );
};
