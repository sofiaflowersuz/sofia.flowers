import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import {
  type AdminOrder, type CreateOrderInput, deliveryFee, isValidSlot, nextStatus, type Order, type OrderStatus,
  type Page, pointsFor, REFERRAL_POINTS,
} from '@sofia/shared';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import type { Customer } from '../auth/session.service.js';
import { fail, PAGE_SIZE, toPage } from '../common/http.js';
import type { Db, Tx } from '../db/database.js';
import { customers, orderItems, orders, products, referrals } from '../db/schema.js';
import { DB } from '../db/token.js';
import { toAdminOrder, toOrder } from './order.mapper.js';
import { PointsService } from './points.service.js';

type OrderRow = typeof orders.$inferSelect;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(PointsService) private readonly points: PointsService,
  ) {}

  async create(input: CreateOrderInput, customer: Customer | null): Promise<Order> {
    const repeated = await this.findByKey(input.idempotencyKey);
    if (repeated) return repeated;

    if (!isValidSlot(input.slot, new Date())) throw fail(HttpStatus.UNPROCESSABLE_ENTITY, 'slot_unavailable');
    if (input.pointsToUse > 0 && !customer) throw fail(HttpStatus.UNAUTHORIZED, 'sign_in_required');

    try {
      return await this.db.transaction((tx) => this.place(tx, input, customer));
    } catch (error) {
      // The same order sent twice at once: the second insert waits, then loses on the unique key.
      const winner = await this.findByKey(input.idempotencyKey);
      if (winner) return winner;
      throw error;
    }
  }

  private async place(tx: Tx, input: CreateOrderInput, customer: Customer | null): Promise<Order> {
    const rows = await tx
      .select()
      .from(products)
      .where(and(eq(products.available, true), inArray(products.id, input.items.map((i) => i.productId))));
    const lines = input.items.map(({ productId, quantity }) => {
      const product = rows.find((row) => row.id === productId);
      if (!product) throw fail(HttpStatus.CONFLICT, 'product_unavailable');
      return {
        productId,
        quantity,
        nameUz: product.nameUz,
        nameRu: product.nameRu,
        price: product.price,
        points: pointsFor(product.price, product.pointsPercent),
      };
    });

    const delivery = input.fulfillment === 'delivery';
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const fee = deliveryFee(subtotal, input.fulfillment, input.deliveryMethod);
    const total = subtotal + fee;
    const amountDue = total - input.pointsToUse;
    if (amountDue !== input.expectedAmountDue || amountDue < 0) throw fail(HttpStatus.CONFLICT, 'price_changed');

    const [order] = await tx
      .insert(orders)
      .values({
        idempotencyKey: input.idempotencyKey,
        customerId: customer?.id ?? null,
        subtotal,
        deliveryFee: fee,
        total,
        pointsUsed: input.pointsToUse,
        amountDue,
        pointsEarned: customer ? lines.reduce((sum, line) => sum + line.points * line.quantity, 0) : 0,
        fulfillment: input.fulfillment,
        deliveryMethod: delivery ? input.deliveryMethod : null,
        district: delivery ? input.district : null,
        address: delivery ? input.address : null,
        lat: delivery ? input.pin?.lat : null,
        lng: delivery ? input.pin?.lng : null,
        slotDate: input.slot.date,
        slotStart: input.slot.start,
        slotEnd: input.slot.end,
        customerName: input.customerName,
        phone: input.phone,
        isGift: input.isGift,
        recipientName: input.isGift ? input.recipientName : null,
        recipientPhone: input.isGift ? input.recipientPhone : null,
        surprise: input.isGift && input.surprise,
        cardText: input.cardText,
        paymentMethod: amountDue === 0 ? 'points' : 'cash',
      })
      .returning();
    const items = await tx.insert(orderItems).values(lines.map((line) => ({ ...line, orderId: order!.id }))).returning();
    // The number typed at checkout also finishes a registration that was left without one.
    if (customer && !customer.phone) await tx.update(customers).set({ phone: input.phone }).where(eq(customers.id, customer.id));
    if (customer && input.pointsToUse > 0) {
      await this.points.change(tx, {
        customerId: customer.id, amount: -input.pointsToUse, reason: 'spend', orderId: order!.id,
      });
    }
    this.logger.log(`Order ${order!.number} placed, ${amountDue} due`);
    return toOrder(order!, items);
  }

  /** Moves an order one step. The step to `delivered` pays out points and any referral. */
  async advance(orderId: string, to: OrderStatus): Promise<AdminOrder> {
    return this.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update');
      if (!order) throw fail(HttpStatus.NOT_FOUND, 'order_not_found');
      if (nextStatus(order.status, order.fulfillment) !== to) throw fail(HttpStatus.CONFLICT, 'wrong_status');

      const [updated] = await tx
        .update(orders)
        .set({ status: to, deliveredAt: to === 'delivered' ? new Date() : null })
        .where(eq(orders.id, orderId))
        .returning();
      if (to === 'delivered') await this.payOut(tx, updated!);
      this.logger.log(`Order ${order.number}: ${order.status} -> ${to}`);
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
      return toAdminOrder(updated!, items);
    });
  }

  private async payOut(tx: Tx, order: OrderRow): Promise<void> {
    if (!order.customerId) return;
    if (order.pointsEarned > 0) {
      await this.points.change(tx, {
        customerId: order.customerId, amount: order.pointsEarned, reason: 'order', orderId: order.id,
      });
    }
    // Claiming the row first means one friend is only ever rewarded once.
    const [referral] = await tx
      .update(referrals)
      .set({ rewardedAt: new Date() })
      .where(and(eq(referrals.referredId, order.customerId), isNull(referrals.rewardedAt)))
      .returning();
    if (referral) {
      await this.points.change(tx, {
        customerId: referral.referrerId, amount: REFERRAL_POINTS, reason: 'referral', orderId: order.id,
      });
    }
  }

  async listForCustomer(customerId: string, page: number): Promise<Page<Order>> {
    const rows = await this.db
      .select().from(orders).where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.number)).limit(PAGE_SIZE + 1).offset(page * PAGE_SIZE);
    return this.withItems(toPage(rows, page), toOrder);
  }

  async listForAdmin(status: OrderStatus | undefined, page: number): Promise<Page<AdminOrder>> {
    const rows = await this.db
      .select().from(orders).where(status && eq(orders.status, status))
      .orderBy(desc(orders.number)).limit(PAGE_SIZE + 1).offset(page * PAGE_SIZE);
    return this.withItems(toPage(rows, page), toAdminOrder);
  }

  private async withItems<T>(
    page: Page<OrderRow>,
    map: (row: OrderRow, items: (typeof orderItems.$inferSelect)[]) => T,
  ): Promise<Page<T>> {
    const ids = page.items.map((row) => row.id);
    const items = ids.length ? await this.db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];
    return { ...page, items: page.items.map((row) => map(row, items.filter((item) => item.orderId === row.id))) };
  }

  private async findByKey(key: string): Promise<Order | null> {
    const [row] = await this.db.select().from(orders).where(eq(orders.idempotencyKey, key));
    if (!row) return null;
    return toOrder(row, await this.db.select().from(orderItems).where(eq(orderItems.orderId, row.id)));
  }
}
