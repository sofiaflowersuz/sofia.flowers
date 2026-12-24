import type { DeliveryMethod, Fulfillment, Slot } from '@sofia/shared';
import { createStore } from './store';

/** Everything typed into checkout. It survives a refresh and the trip to Google and back. */
export interface Draft {
  fulfillment: Fulfillment;
  deliveryMethod: DeliveryMethod;
  slot: Slot | null;
  district: string;
  address: string;
  pin: { lat: number; lng: number } | null;
  name: string;
  phone: string;
  isGift: boolean;
  recipientName: string;
  recipientPhone: string;
  surprise: boolean;
  cardText: string;
  usePoints: boolean;
  /** Empty means "as many as possible". */
  pointsAmount: string;
}

const empty: Draft = {
  fulfillment: 'delivery', deliveryMethod: 'courier', slot: null, district: '', address: '', pin: null, name: '',
  phone: '', isGift: false, recipientName: '', recipientPhone: '', surprise: false, cardText: '', usePoints: false,
  pointsAmount: '',
};

const store = createStore<Draft>('sofia.checkout', empty, (saved) => {
  const result = { ...empty };
  if (typeof saved !== 'object' || saved === null) return result;
  for (const key of Object.keys(empty) as (keyof Draft)[]) {
    const value = (saved as Partial<Draft>)[key];
    if (value !== undefined && (empty[key] === null || typeof value === typeof empty[key])) Object.assign(result, { [key]: value });
  }
  return result;
});

export const useDraft = store.use;
export const updateDraft = (change: Partial<Draft>) => store.set({ ...store.get(), ...change });

/** After an order: keep the address and contacts for next time, forget what belonged to this gift. */
export const finishDraft = () =>
  updateDraft({
    slot: null, isGift: false, recipientName: '', recipientPhone: '', surprise: false, cardText: '', usePoints: false,
    pointsAmount: '',
  });
