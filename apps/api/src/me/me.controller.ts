import { Body, Controller, Get, Inject, Patch, Query, UseGuards } from '@nestjs/common';
import type { Order, Page, PointsEntry, SessionUser } from '@sofia/shared';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { CurrentCustomer, CustomerGuard } from '../auth/guards.js';
import { type Customer, SessionService } from '../auth/session.service.js';
import { PAGE_SIZE, toPage, ZodPipe } from '../common/http.js';
import type { Db } from '../db/database.js';
import { customers, orders, pointsLedger } from '../db/schema.js';
import { DB } from '../db/token.js';
import { phoneSchema } from '../orders/orders.controller.js';
import { OrdersService } from '../orders/orders.service.js';

const pageSchema = z.object({ page: z.coerce.number().int().min(0).max(10_000).default(0) });
const profileSchema = z.object({
  name: z.string().trim().max(80).transform((v) => v || null),
  phone: z.union([z.literal('').transform(() => null), phoneSchema]),
});

@Controller('me')
@UseGuards(CustomerGuard)
export class MeController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(OrdersService) private readonly orders: OrdersService,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}

  @Patch()
  async update(
    @CurrentCustomer() customer: Customer,
    @Body(new ZodPipe(profileSchema)) body: z.infer<typeof profileSchema>,
  ): Promise<SessionUser> {
    const [updated] = await this.db.update(customers).set(body).where(eq(customers.id, customer.id)).returning();
    return this.sessions.toUser(updated!);
  }

  @Get('orders')
  listOrders(
    @CurrentCustomer() customer: Customer,
    @Query(new ZodPipe(pageSchema)) { page }: z.infer<typeof pageSchema>,
  ): Promise<Page<Order>> {
    return this.orders.listForCustomer(customer.id, page);
  }

  @Get('points')
  async listPoints(
    @CurrentCustomer() customer: Customer,
    @Query(new ZodPipe(pageSchema)) { page }: z.infer<typeof pageSchema>,
  ): Promise<Page<PointsEntry>> {
    const rows = await this.db
      .select({
        id: pointsLedger.id,
        amount: pointsLedger.amount,
        reason: pointsLedger.reason,
        orderNumber: orders.number,
        orderOwner: orders.customerId,
        createdAt: pointsLedger.createdAt,
      })
      .from(pointsLedger)
      .leftJoin(orders, eq(orders.id, pointsLedger.orderId))
      .where(eq(pointsLedger.customerId, customer.id))
      .orderBy(desc(pointsLedger.id))
      .limit(PAGE_SIZE + 1)
      .offset(page * PAGE_SIZE);
    return toPage(
      rows.map(({ orderOwner, ...row }) => ({
        ...row,
        // A referral entry points at the friend's order, which is not this customer's to see.
        orderNumber: orderOwner === customer.id ? row.orderNumber : null,
        createdAt: row.createdAt.toISOString(),
      })),
      page,
    );
  }
}
