import { createStore } from './store';

/** Flowers marked with a heart. Kept on this device only. */
const store = createStore<string[]>('sofia.favourites', [], (saved) =>
  Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [],
);

export const useFavourites = store.use;

export function toggleFavourite(productId: string): void {
  const list = store.get();
  store.set(list.includes(productId) ? list.filter((id) => id !== productId) : [...list, productId]);
}
