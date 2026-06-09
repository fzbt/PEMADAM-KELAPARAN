'use client';

import { create } from 'zustand';

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface UserInfo {
  id: string;
  username: string;
  role: string;
}

interface AppState {
  // Auth
  token: string | null;
  user: UserInfo | null;
  setAuth: (token: string, user: UserInfo) => void;
  logout: () => void;

  // Navigation
  currentPage: string;
  setCurrentPage: (page: string) => void;

  // Cart (for POS)
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Auth
  token: null,
  user: null,
  setAuth: (token, user) => set({ token, user }),
  logout: () => set({ token: null, user: null, currentPage: 'login', cartItems: [] }),

  // Navigation
  currentPage: 'login',
  setCurrentPage: (page) => set({ currentPage: page }),

  // Cart
  cartItems: [],
  addToCart: (product) => {
    const { cartItems } = get();
    const existingItem = cartItems.find((item) => item.product.id === product.id);

    if (existingItem) {
      if (existingItem.quantity >= product.stock) return;
      set({
        cartItems: cartItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ),
      });
    } else {
      if (product.stock <= 0) return;
      set({ cartItems: [...cartItems, { product, quantity: 1 }] });
    }
  },
  removeFromCart: (productId) => {
    set({ cartItems: get().cartItems.filter((item) => item.product.id !== productId) });
  },
  updateCartQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      set({ cartItems: get().cartItems.filter((item) => item.product.id !== productId) });
      return;
    }
    set({
      cartItems: get().cartItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      ),
    });
  },
  clearCart: () => set({ cartItems: [] }),
  getCartTotal: () => {
    return get().cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  },
}));
