import type { ProductCategory, SocialNetwork } from '@sofia/shared';
import { sql } from 'drizzle-orm';
import {
  boolean, check, customType, date, doublePrecision, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp,
  uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const orderStatus = pgEnum('order_status', ['accepted', 'preparing', 'on_the_way', 'delivered']);
export const fulfillment = pgEnum('fulfillment', ['delivery', 'pickup']);
export const deliveryMethod = pgEnum('delivery_method', ['courier', 'express']);
export const paymentMethod = pgEnum('payment_method', ['cash', 'points']);
export const pointsReason = pgEnum('points_reason', ['order', 'game', 'referral', 'spend', 'adjust', 'instagram', 'telegram']);

// Row level security is on and has no policies: Supabase exposes public tables over its own API, and this closes them.
// The server connects as the owner of the tables, so it is not affected.
export const products = pgTable('products', {
  id: text('id').primaryKey(),
  nameUz: text('name_uz').notNull(),
  nameRu: text('name_ru').notNull(),
  brand: text('brand').notNull().default('Sofia Flowers'),
  description: text('description'),
  descriptionRu: text('description_ru'),
  category: text('category').$type<ProductCategory>().notNull(),
  price: integer('price').notNull(),
  oldPrice: integer('old_price'),
  pointsPercent: integer('points_percent').notNull().default(10),
  images: jsonb('images').$type<string[]>().notNull(),
  available: boolean('available').notNull().default(true),
  onSale: boolean('on_sale').notNull().default(false),
  onHome: boolean('on_home').notNull().default(true),
  position: integer('position').notNull().default(0),
}, (t) => [
  check('products_price_positive', sql`${t.price} > 0`),
  check('products_points_percent_range', sql`${t.pointsPercent} between 0 and 100`),
  check('products_old_price_higher', sql`${t.oldPrice} is null or ${t.oldPrice} > ${t.price}`),
]).enableRLS();

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => 'bytea' });

/** Photos uploaded in the admin panel. A row never changes, so browsers may keep it forever. */
export const productImages = pgTable('product_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: text('type').notNull(),
  bytes: bytea('bytes').notNull(),
  createdAt: createdAt(),
}).enableRLS();

export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  googleId: text('google_id').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  phone: text('phone'),
  pointsBalance: integer('points_balance').notNull().default(0),
  gamePointsTotal: integer('game_points_total').notNull().default(0),
  referralCode: text('referral_code').notNull().unique(),
  createdAt: createdAt(),
}, (t) => [
  check('customers_balance_not_negative', sql`${t.pointsBalance} >= 0`),
  check('customers_game_cap', sql`${t.gamePointsTotal} between 0 and 25000`),
]).enableRLS();

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  customerId: uuid('customer_id').notNull().references(() => customers.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}).enableRLS();

/** People who run the shop. They sign in with a login and password, separately from customers. */
export const staff = pgTable('staff', {
  id: uuid('id').primaryKey().defaultRandom(),
  login: text('login').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  /** An owner can also add and remove other staff. */
  owner: boolean('owner').notNull().default(false),
  createdAt: createdAt(),
}).enableRLS();

export const staffSessions = pgTable('staff_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  staffId: uuid('staff_id').notNull().references(() => staff.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}).enableRLS();

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  number: serial('number').notNull().unique(),
  idempotencyKey: uuid('idempotency_key').notNull().unique(),
  customerId: uuid('customer_id').references(() => customers.id),
  status: orderStatus('status').notNull().default('accepted'),
  subtotal: integer('subtotal').notNull(),
  deliveryFee: integer('delivery_fee').notNull(),
  total: integer('total').notNull(),
  pointsUsed: integer('points_used').notNull().default(0),
  amountDue: integer('amount_due').notNull(),
  pointsEarned: integer('points_earned').notNull(),
  fulfillment: fulfillment('fulfillment').notNull(),
  deliveryMethod: deliveryMethod('delivery_method'),
  district: text('district'),
  address: text('address'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  slotDate: date('slot_date').notNull(),
  slotStart: text('slot_start').notNull(),
  slotEnd: text('slot_end').notNull(),
  customerName: text('customer_name'),
  phone: text('phone').notNull(),
  isGift: boolean('is_gift').notNull().default(false),
  recipientName: text('recipient_name'),
  recipientPhone: text('recipient_phone'),
  surprise: boolean('surprise').notNull().default(false),
  cardText: text('card_text'),
  paymentMethod: paymentMethod('payment_method').notNull(),
  createdAt: createdAt(),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
}, (t) => [
  index('orders_customer_idx').on(t.customerId, t.number),
  index('orders_status_idx').on(t.status, t.number),
  check('orders_sums', sql`${t.total} = ${t.subtotal} + ${t.deliveryFee} and ${t.amountDue} = ${t.total} - ${t.pointsUsed} and ${t.amountDue} >= 0 and ${t.pointsUsed} >= 0`),
]).enableRLS();

export const orderItems = pgTable('order_items', {
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: text('product_id').notNull().references(() => products.id),
  nameUz: text('name_uz').notNull(),
  nameRu: text('name_ru').notNull(),
  quantity: integer('quantity').notNull(),
  price: integer('price').notNull(),
  points: integer('points').notNull(),
}, (t) => [
  primaryKey({ columns: [t.orderId, t.productId] }),
  check('order_items_quantity_positive', sql`${t.quantity} > 0`),
]).enableRLS();

export const pointsLedger = pgTable('points_ledger', {
  id: serial('id').primaryKey(),
  customerId: uuid('customer_id').notNull().references(() => customers.id),
  amount: integer('amount').notNull(),
  reason: pointsReason('reason').notNull(),
  orderId: uuid('order_id').references(() => orders.id),
  note: text('note'),
  createdAt: createdAt(),
}, (t) => [
  index('points_ledger_customer_idx').on(t.customerId, t.id),
  uniqueIndex('points_ledger_once_per_order').on(t.orderId, t.reason).where(sql`${t.orderId} is not null`),
]).enableRLS();

export const referrals = pgTable('referrals', {
  referredId: uuid('referred_id').primaryKey().references(() => customers.id),
  referrerId: uuid('referrer_id').notNull().references(() => customers.id),
  createdAt: createdAt(),
  rewardedAt: timestamp('rewarded_at', { withTimezone: true }),
}, (t) => [check('referrals_not_self', sql`${t.referredId} <> ${t.referrerId}`)]).enableRLS();

export const gameResults = pgTable('game_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  customerId: uuid('customer_id').notNull().references(() => customers.id),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  obstacles: integer('obstacles'),
  points: integer('points').notNull().default(0),
}, (t) => [index('game_results_customer_idx').on(t.customerId, t.obstacles)]).enableRLS();

/** One row per network and customer, so following the shop pays once. */
export const socialBonuses = pgTable('social_bonuses', {
  customerId: uuid('customer_id').notNull().references(() => customers.id),
  network: text('network').$type<SocialNetwork>().notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.customerId, t.network] })]).enableRLS();
