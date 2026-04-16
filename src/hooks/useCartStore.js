import { create } from 'zustand';

export const useCartStore = create((set, get) => ({
  items: [],
  blockedDates: [], // NOVO: Cofre global para os feriados
  
  setBlockedDates: (dates) => set({ blockedDates: dates }),

  addItem: (product, quantity = 1) => {
    const { items } = get();
    const existingItem = items.find(item => item.id === product.id);
    
    if (existingItem) {
      set({ items: items.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + quantity } 
          : item
      )});
    } else {
      set({ items: [...items, { ...product, quantity }] });
    }
  },

  removeItem: (productId) => {
    set({ items: get().items.filter(item => item.id !== productId) });
  },

  clearCart: () => set({ items: [] }),

  getCartTotal: () => {
    return get().items.reduce((total, item) => total + (item.price * item.quantity), 0);
  }
}));
