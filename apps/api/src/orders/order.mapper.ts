import type { AdminOrder, Order } from '@sofia/shared';
import type { orderItems, orders } from '../db/schema.js';

type OrderRow = typeof orders.$inferSelect;
type ItemRow = typeof orderItems.$inferSelect;

export function toOrder(row: OrderRow, items: ItemRow[]): Order {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    subtotal: row.subtotal,
    deliveryFee: row.deliveryFee,
    total: row.total,
    pointsUsed: row.pointsUsed,
    amountDue: row.amountDue,
    pointsEarned: row.pointsEarned,
    fulfillment: row.fulfillment,
    deliveryMethod: row.deliveryMethod,
    district: row.district,
    address: row.address,
    slotDate: row.slotDate,
    slotStart: row.slotStart,
    slotEnd: row.slotEnd,
    paymentMethod: row.paymentMethod,
    createdAt: row.createdAt.toISOString(),
    items: items.map(({ productId, nameUz, nameRu, quantity, price }) => ({ productId, nameUz, nameRu, quantity, price })),
  };
}

export function toAdminOrder(row: OrderRow, items: ItemRow[]): AdminOrder {
  return {
    ...toOrder(row, items),
    customerName: row.customerName,
    phone: row.phone,
    isGift: row.isGift,
    recipientName: row.recipientName,
    recipientPhone: row.recipientPhone,
    surprise: row.surprise,
    cardText: row.cardText,
    lat: row.lat,
    lng: row.lng,
    hasAccount: row.customerId !== null,
  };
}
