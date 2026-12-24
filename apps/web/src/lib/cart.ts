import { MAX_QUANTITY } from '@sofia/shared';
import { createStore } from './store';

export type Cart = Record<string, number>;

const store = createStore<Cart>('sofia.cart', {}, (saved) => {
  if (typeof saved !== 'object' || saved === null) return {};
  return Object.fromEntries(
    Object.entries(saved).filter(([, n]) => Number.isInteger(n) && n > 0 && n <= MAX_QUANTITY),
  ) as Cart;
});

export const useCart = store.use;

export function setQuantity(productId: string, quantity: number): void {
  const next = { ...store.get() };
  if (quantity > 0) next[productId] = Math.min(quantity, MAX_QUANTITY);
  else delete next[productId];
  store.set(next);
}

export const addToCart = (productId: string) => setQuantity(productId, (store.get()[productId] ?? 0) + 1);
export const clearCart = () => store.set({});
export const countItems = (cart: Cart) => Object.values(cart).reduce((sum, n) => sum + n, 0);
