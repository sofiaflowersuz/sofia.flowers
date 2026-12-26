import { Controller, Get, HttpCode, HttpStatus, Inject, Param, Post, UseGuards } from '@nestjs/common';
import { SOCIAL_NETWORKS, SOCIAL_REWARD, type SocialNetwork } from '@sofia/shared';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { CurrentCustomer, RegisteredGuard } from '../auth/guards.js';
import type { Customer } from '../auth/session.service.js';
import { fail, ZodPipe } from '../common/http.js';
import type { Db } from '../db/database.js';
import { socialBonuses } from '../db/schema.js';
import { DB } from '../db/token.js';
import { PointsService } from '../orders/points.service.js';

/**
 * Points for following the shop. Instagram does not tell other sites who follows an account,
 * so the customer's word is taken, and each network pays an account once.
 */
@Controller('bonuses')
@UseGuards(RegisteredGuard)
export class BonusController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(PointsService) private readonly points: PointsService,
  ) {}

  @Get()
  async taken(@CurrentCustomer() customer: Customer): Promise<{ taken: SocialNetwork[] }> {
    const rows = await this.db.select({ network: socialBonuses.network }).from(socialBonuses).where(eq(socialBonuses.customerId, customer.id));
    return { taken: rows.map((row) => row.network) };
  }

  @Post(':network')
  @HttpCode(200)
  async take(
    @CurrentCustomer() customer: Customer,
    @Param('network', new ZodPipe(z.enum(SOCIAL_NETWORKS))) network: SocialNetwork,
  ): Promise<{ awarded: number }> {
    return this.db.transaction(async (tx) => {
      // The primary key decides: of two requests sent together only one inserts a row.
      const added = await tx.insert(socialBonuses).values({ customerId: customer.id, network }).onConflictDoNothing().returning();
      if (added.length === 0) throw fail(HttpStatus.CONFLICT, 'bonus_taken');
      await this.points.change(tx, { customerId: customer.id, amount: SOCIAL_REWARD, reason: network });
      return { awarded: SOCIAL_REWARD };
    });
  }
}
