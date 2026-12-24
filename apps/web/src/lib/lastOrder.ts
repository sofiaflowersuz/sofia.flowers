import type { Order } from '@sofia/shared';

const KEY = 'sofia.lastOrder';

/** Kept for this tab only, so the confirmation page survives a refresh but not on a shared phone. */
export function saveLastOrder(order: Order): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    // The order itself is safe on the server; only this page's memory is missing.
  }
}

export function readLastOrder(): Order | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Order | null;
  } catch {
    return null;
  }
}
