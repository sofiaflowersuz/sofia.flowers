/** All money is whole so'm. 1 point = 1 so'm. */
export const COURIER_FEE = 25_000;
export const EXPRESS_FEE = 45_000;
export const FREE_COURIER_ABOVE = 600_000;
export const REFERRAL_POINTS = 5_000;
export const MAX_QUANTITY = 99;

export type Fulfillment = 'delivery' | 'pickup';
export type DeliveryMethod = 'courier' | 'express';

export function pointsFor(price: number, percent = 10): number {
  return Math.floor((price * percent) / 100);
}

export function deliveryFee(subtotal: number, fulfillment: Fulfillment, method: DeliveryMethod): number {
  if (fulfillment === 'pickup') return 0;
  if (method === 'express') return EXPRESS_FEE;
  return subtotal > FREE_COURIER_ABOVE ? 0 : COURIER_FEE;
}

export const PRICE_RANGES = [
  { id: 'all', min: 0, max: Infinity },
  { id: 'low', min: 300_000, max: 500_000 },
  { id: 'mid', min: 500_000, max: 1_000_000 },
  { id: 'high', min: 1_000_001, max: Infinity },
] as const;
export type PriceRangeId = (typeof PRICE_RANGES)[number]['id'];

export function inPriceRange(price: number, id: PriceRangeId): boolean {
  const range = PRICE_RANGES.find((r) => r.id === id)!;
  return price >= range.min && price <= range.max;
}
