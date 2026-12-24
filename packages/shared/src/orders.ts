import type { DeliveryMethod, Fulfillment } from './pricing.js';

export const ORDER_STATUSES = ['accepted', 'preparing', 'on_the_way', 'delivered'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Orders only move forward, one step at a time. Pickup orders have no road step. */
export function nextStatus(status: OrderStatus, fulfillment: Fulfillment): OrderStatus | null {
  if (status === 'accepted') return 'preparing';
  if (status === 'preparing') return fulfillment === 'pickup' ? 'delivered' : 'on_the_way';
  if (status === 'on_the_way') return 'delivered';
  return null;
}

export interface Product {
  id: string;
  nameUz: string;
  nameRu: string;
  price: number;
  oldPrice: number | null;
  points: number;
  image: string;
  onSale: boolean;
  onHome: boolean;
}

export interface OrderItem {
  productId: string;
  nameUz: string;
  nameRu: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  number: number;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  total: number;
  pointsUsed: number;
  amountDue: number;
  pointsEarned: number;
  fulfillment: Fulfillment;
  deliveryMethod: DeliveryMethod | null;
  district: string | null;
  address: string | null;
  slotDate: string;
  slotStart: string;
  slotEnd: string;
  paymentMethod: 'cash' | 'points';
  createdAt: string;
  items: OrderItem[];
}

export interface AdminOrder extends Order {
  customerName: string | null;
  phone: string;
  isGift: boolean;
  recipientName: string | null;
  recipientPhone: string | null;
  surprise: boolean;
  cardText: string | null;
  lat: number | null;
  lng: number | null;
  hasAccount: boolean;
}

export interface SessionUser {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  points: number;
  gamePoints: number;
  referralCode: string;
  isAdmin: boolean;
}

export interface SessionInfo {
  user: SessionUser | null;
  googleEnabled: boolean;
  devLogin: boolean;
}

export type PointsReason = 'order' | 'game' | 'referral' | 'spend' | 'adjust';
export interface PointsEntry {
  id: number;
  amount: number;
  reason: PointsReason;
  orderNumber: number | null;
  createdAt: string;
}

export interface AdminCustomer {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  points: number;
  orders: number;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  nextPage: number | null;
}

export interface CreateOrderInput {
  idempotencyKey: string;
  items: { productId: string; quantity: number }[];
  fulfillment: Fulfillment;
  deliveryMethod: DeliveryMethod;
  slot: { date: string; start: string; end: string };
  district?: string;
  address?: string;
  pin?: { lat: number; lng: number };
  customerName?: string;
  phone: string;
  isGift: boolean;
  recipientName?: string;
  recipientPhone?: string;
  surprise: boolean;
  cardText?: string;
  pointsToUse: number;
  /** What the customer saw on the button. The server refuses if it computes something else. */
  expectedAmountDue: number;
}
