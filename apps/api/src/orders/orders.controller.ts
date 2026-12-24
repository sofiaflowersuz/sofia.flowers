import { Body, Controller, Inject, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { type CreateOrderInput, DISTRICTS, inTashkent, MAX_QUANTITY, normalizePhone, type Order } from '@sofia/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { SessionService } from '../auth/session.service.js';
import { ZodPipe } from '../common/http.js';
import { OrdersService } from './orders.service.js';

export const phoneSchema = z.string().max(30).transform((value, ctx) => {
  const phone = normalizePhone(value);
  if (phone) return phone;
  ctx.addIssue({ code: 'custom', message: 'Not a +998 phone number' });
  return z.NEVER;
});
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => value || undefined);

const createSchema = z
  .object({
    idempotencyKey: z.uuid(),
    items: z
      .array(z.object({ productId: z.string().max(80), quantity: z.int().min(1).max(MAX_QUANTITY) }))
      .min(1)
      .max(50)
      .refine((items) => new Set(items.map((i) => i.productId)).size === items.length),
    fulfillment: z.enum(['delivery', 'pickup']),
    deliveryMethod: z.enum(['courier', 'express']),
    slot: z.object({ date: z.string(), start: z.string(), end: z.string() }),
    district: z.enum(DISTRICTS.map((d) => d.id)).optional(),
    address: optionalText(300),
    pin: z
      .object({ lat: z.number(), lng: z.number() })
      .refine((pin) => inTashkent(pin.lat, pin.lng))
      .optional(),
    customerName: optionalText(80),
    phone: phoneSchema,
    isGift: z.boolean(),
    recipientName: optionalText(80),
    recipientPhone: phoneSchema.optional(),
    surprise: z.boolean(),
    cardText: optionalText(500),
    pointsToUse: z.int().min(0),
    expectedAmountDue: z.int().min(0),
  })
  .superRefine((order, ctx) => {
    const required = (path: string) => ctx.addIssue({ code: 'custom', path: [path], message: 'Required' });
    if (order.fulfillment === 'delivery' && !order.district) required('district');
    if (order.fulfillment === 'delivery' && !order.address) required('address');
    if (order.isGift && !order.recipientPhone) required('recipientPhone');
  });

@Controller('orders')
export class OrdersController {
  constructor(
    @Inject(OrdersService) private readonly orders: OrdersService,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async create(@Body(new ZodPipe(createSchema)) input: CreateOrderInput, @Req() req: Request): Promise<Order> {
    return this.orders.create(input, await this.sessions.current(req));
  }
}
