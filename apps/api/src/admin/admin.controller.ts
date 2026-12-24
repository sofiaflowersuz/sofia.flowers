import { Body, Controller, Get, HttpCode, Inject, Logger, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { type AdminCustomer, type AdminOrder, ORDER_STATUSES, type Page } from '@sofia/shared';
import { count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { AdminGuard, CurrentCustomer } from '../auth/guards.js';
import type { Customer } from '../auth/session.service.js';
import { PAGE_SIZE, toPage, ZodPipe } from '../common/http.js';
import type { Db } from '../db/database.js';
import { customers, orders } from '../db/schema.js';
import { DB } from '../db/token.js';
import { OrdersService } from '../orders/orders.service.js';
import { PointsService } from '../orders/points.service.js';

const page = z.coerce.number().int().min(0).max(10_000).default(0);
const ordersQuery = z.object({ page, status: z.enum(ORDER_STATUSES).optional() });
const customersQuery = z.object({ page, q: z.string().trim().max(80).default('') });
const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
const adjustSchema = z.object({
  amount: z.int().min(-100_000_000).max(100_000_000).refine((n) => n !== 0),
  note: z.string().trim().min(1).max(200),
});

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  private readonly logger = new Logger(AdminController.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(OrdersService) private readonly orders: OrdersService,
    @Inject(PointsService) private readonly points: PointsService,
  ) {}

  @Get('orders')
  listOrders(@Query(new ZodPipe(ordersQuery)) query: z.infer<typeof ordersQuery>): Promise<Page<AdminOrder>> {
    return this.orders.listForAdmin(query.status, query.page);
  }

  @Patch('orders/:id/status')
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(statusSchema)) body: z.infer<typeof statusSchema>,
  ): Promise<AdminOrder> {
    return this.orders.advance(id, body.status);
  }

  @Get('customers')
  async listCustomers(@Query(new ZodPipe(customersQuery)) query: z.infer<typeof customersQuery>): Promise<Page<AdminCustomer>> {
    const like = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`;
    const rows = await this.db
      .select({
        id: customers.id,
        name: customers.name,
        email: customers.email,
        phone: customers.phone,
        points: customers.pointsBalance,
        orders: count(orders.id),
        createdAt: customers.createdAt,
      })
      .from(customers)
      .leftJoin(orders, eq(orders.customerId, customers.id))
      .where(query.q ? or(ilike(customers.name, like), ilike(customers.email, like), ilike(customers.phone, like)) : undefined)
      .groupBy(customers.id)
      .orderBy(desc(customers.createdAt), customers.id)
      .limit(PAGE_SIZE + 1)
      .offset(query.page * PAGE_SIZE);
    return toPage(rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })), query.page);
  }

  @Post('customers/:id/adjust')
  @HttpCode(200)
  async adjust(
    @CurrentCustomer() admin: Customer,
    @Param('id', ParseUUIDPipe) customerId: string,
    @Body(new ZodPipe(adjustSchema)) body: z.infer<typeof adjustSchema>,
  ): Promise<{ points: number }> {
    const points = await this.db.transaction((tx) => this.points.change(tx, { customerId, reason: 'adjust', ...body }));
    this.logger.log(`Admin ${admin.id} changed points of ${customerId} by ${body.amount}`);
    return { points };
  }
}
