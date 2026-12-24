import { useSyncExternalStore } from 'react';

/** A value kept in localStorage, shared by every component and every open tab. */
export function createStore<T>(key: string, fallback: T, read: (saved: unknown) => T) {
  const listeners = new Set<() => void>();
  let value = load();

  function load(): T {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? fallback : read(JSON.parse(saved));
    } catch {
      return fallback;
    }
  }

  function emit() {
    listeners.forEach((listener) => listener());
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    value = load();
    emit();
  });

  const store = {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage is full or blocked: the value still works until the page closes.
      }
      emit();
    },
    use: () =>
      useSyncExternalStore((listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }, store.get),
  };
  return store;
}
