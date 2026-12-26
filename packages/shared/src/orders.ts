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

export const PRODUCT_CATEGORIES = ['bouquet', 'roses', 'basket', 'box'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const MAX_PRICE = 100_000_000;

export interface Product {
  id: string;
  category: ProductCategory;
  nameUz: string;
  nameRu: string;
  price: number;
  oldPrice: number | null;
  points: number;
  /** Empty until an admin writes something. */
  descriptionUz: string;
  descriptionRu: string;
  image: string;
  onSale: boolean;
  onHome: boolean;
}

export interface AdminProduct extends Product {
  /** False: not for sale, hidden from the shop, still shown in old orders. */
  available: boolean;
  /** Share of the price given back as points. */
  pointsPercent: number;
}

export const MAX_DESCRIPTION = 1000;

/** What an admin fills in. `image` is a path returned by the upload, or the current one. */
export type ProductInput = Pick<AdminProduct, 'nameUz' | 'nameRu' | 'category' | 'price' | 'oldPrice' | 'descriptionUz' | 'descriptionRu' | 'pointsPercent' | 'image' | 'available' | 'onSale' | 'onHome'>;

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

export interface StaffMember {
  id: string;
  login: string;
  name: string;
  owner: boolean;
}

export const STAFF_LOGIN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export interface SessionInfo {
  user: SessionUser | null;
  /** Who may open the admin panel in this browser: a staff member, or a customer listed in ADMIN_EMAILS. */
  admin: { name: string; owner: boolean; staff: boolean } | null;
  googleEnabled: boolean;
  devLogin: boolean;
}

/** Following the shop on these pays once per account. */
export const SOCIAL_NETWORKS = ['instagram', 'telegram'] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export const SOCIAL_REWARD = 1_000;

export type PointsReason = 'order' | 'game' | 'referral' | 'spend' | 'adjust' | SocialNetwork;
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
