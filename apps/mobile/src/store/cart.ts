import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStore } from '../lib/storage';
import {
  addLine,
  cartTotals,
  removeLine,
  setLineQuantity,
  type CartLine,
  type CartTotals,
  type NewCartLine,
} from './cart-math';

export interface CartState {
  readonly lines: readonly CartLine[];
  readonly couponCode: string | null;
  add: (line: NewCartLine, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  restore: (lines: readonly CartLine[], couponCode: string | null) => void;
  setCoupon: (code: string | null) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      couponCode: null,
      add: (line, quantity = 1) => set((state) => ({ lines: addLine(state.lines, line, quantity) })),
      setQuantity: (variantId, quantity) =>
        set((state) => ({ lines: setLineQuantity(state.lines, variantId, quantity) })),
      remove: (variantId) => set((state) => ({ lines: removeLine(state.lines, variantId) })),
      clear: () => set({ lines: [], couponCode: null }),
      restore: (lines, couponCode) => set({ lines, couponCode }),
      setCoupon: (code) => set({ couponCode: code }),
    }),
    {
      name: 'zoobazar.cart.v1',
      storage: createJSONStorage(() => ({
        getItem: (key) => deviceStore.getString(key) ?? null,
        setItem: (key, value) => deviceStore.set(key, value),
        removeItem: (key) => deviceStore.remove(key),
      })),
      partialize: (state) => ({ lines: state.lines, couponCode: state.couponCode }),
    },
  ),
);

export function useCartTotals(): CartTotals {
  const lines = useCart((state) => state.lines);
  return cartTotals(lines);
}

export function useCartCount(): number {
  return useCart((state) => state.lines.reduce((total, line) => total + line.quantity, 0));
}
