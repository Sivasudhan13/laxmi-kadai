import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Product, User } from '../types';
import { apiFetch } from '../lib/api';

interface StoreState {
  token: string | null;
  user: User | null;
  cart: CartItem[];
  wishlistIds: string[];
  recentlyViewed: Product[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;

  setAuth: (token: string, user: User) => void;
  setUser: (user: User | null) => void;
  logout: () => void;

  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;

  addToCart: (item: CartItem) => void;
  updateCartQuantity: (productId: string, selectedColor: string, selectedSize: string, quantity: number) => void;
  removeFromCart: (productId: string, selectedColor: string, selectedSize: string) => void;
  setCart: (items: CartItem[]) => void;
  clearCart: () => void;
  syncCartWithServer: () => Promise<void>;

  toggleWishlist: (productId: string) => Promise<boolean>;
  setWishlistIds: (ids: string[]) => void;
  addRecentlyViewed: (product: Product) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      cart: [],
      wishlistIds: [],
      recentlyViewed: [],
      isCartOpen: false,
      isSearchOpen: false,
      quickViewProduct: null,

      setAuth: (token, user) => {
        localStorage.setItem('laxmi_token', token);
        set({
          token,
          user,
          wishlistIds: user.wishlist || [],
        });
        // Sync local guest cart to server
        const localCart = get().cart;
        if (localCart.length > 0) {
          apiFetch<{ items: CartItem[] }>('/api/cart', {
            method: 'PUT',
            token,
            body: JSON.stringify({
              items: localCart.map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
                selectedColor: i.selectedColor,
                selectedSize: i.selectedSize,
              })),
            }),
          })
            .then((res) => set({ cart: res.items }))
            .catch(() => {});
        } else {
          apiFetch<{ items: CartItem[] }>('/api/cart', { token })
            .then((res) => set({ cart: res.items }))
            .catch(() => {});
        }
      },

      setUser: (user) => set({ user }),

      logout: () => {
        localStorage.removeItem('laxmi_token');
        set({ token: null, user: null, wishlistIds: [] });
      },

      setCartOpen: (open) => set({ isCartOpen: open }),
      setSearchOpen: (open) => set({ isSearchOpen: open }),
      setQuickViewProduct: (product) => set({ quickViewProduct: product }),

      addToCart: (item) => {
        const current = get().cart;
        const idx = current.findIndex(
          (i) =>
            i.productId === item.productId &&
            i.selectedColor === item.selectedColor &&
            i.selectedSize === item.selectedSize
        );
        let next: CartItem[];
        if (idx >= 0) {
          next = current.map((i, index) =>
            index === idx
              ? { ...i, quantity: Math.min(i.product.stock || 99, i.quantity + item.quantity) }
              : i
          );
        } else {
          next = [...current, item];
        }
        set({ cart: next, isCartOpen: true });
        get().syncCartWithServer();
      },

      updateCartQuantity: (productId, selectedColor, selectedSize, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(productId, selectedColor, selectedSize);
          return;
        }
        const next = get().cart.map((i) =>
          i.productId === productId &&
          i.selectedColor === selectedColor &&
          i.selectedSize === selectedSize
            ? { ...i, quantity: Math.min(i.product.stock || 99, quantity) }
            : i
        );
        set({ cart: next });
        get().syncCartWithServer();
      },

      removeFromCart: (productId, selectedColor, selectedSize) => {
        const next = get().cart.filter(
          (i) =>
            !(
              i.productId === productId &&
              i.selectedColor === selectedColor &&
              i.selectedSize === selectedSize
            )
        );
        set({ cart: next });
        get().syncCartWithServer();
      },

      setCart: (items) => set({ cart: items }),

      clearCart: () => {
        set({ cart: [] });
        get().syncCartWithServer();
      },

      syncCartWithServer: async () => {
        const { token, cart } = get();
        if (!token) return;
        try {
          await apiFetch('/api/cart', {
            method: 'PUT',
            token,
            body: JSON.stringify({
              items: cart.map((i) => ({
                productId: i.productId,
                quantity: i.quantity,
                selectedColor: i.selectedColor,
                selectedSize: i.selectedSize,
              })),
            }),
          });
        } catch {
          // Ignore background sync failure
        }
      },

      toggleWishlist: async (productId) => {
        const { token, wishlistIds } = get();
        const exists = wishlistIds.includes(productId);
        const optimistic = exists
          ? wishlistIds.filter((id) => id !== productId)
          : [...wishlistIds, productId];
        set({ wishlistIds: optimistic });

        if (token) {
          try {
            const res = await apiFetch<{ wishlistIds: string[]; inWishlist: boolean }>(
              `/api/wishlist/toggle/${productId}`,
              { method: 'POST', token }
            );
            set({ wishlistIds: res.wishlistIds });
            return res.inWishlist;
          } catch {
            set({ wishlistIds });
          }
        }
        return !exists;
      },

      setWishlistIds: (ids) => set({ wishlistIds: ids }),

      addRecentlyViewed: (product) => {
        const current = get().recentlyViewed.filter((p) => p._id !== product._id);
        set({ recentlyViewed: [product, ...current].slice(0, 6) });
      },
    }),
    {
      name: 'laxmi-store',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        cart: state.cart,
        wishlistIds: state.wishlistIds,
        recentlyViewed: state.recentlyViewed,
      }),
    }
  )
);
