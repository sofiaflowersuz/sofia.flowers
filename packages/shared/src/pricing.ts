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
