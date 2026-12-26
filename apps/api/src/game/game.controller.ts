import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { gameReward, minGameDuration } from '@sofia/shared';
import { and, eq, isNull, max, sql } from 'drizzle-orm';
import { z } from 'zod';
import { CurrentCustomer, RegisteredGuard } from '../auth/guards.js';
import type { Customer } from '../auth/session.service.js';
import { fail, ZodPipe } from '../common/http.js';
import type { Db } from '../db/database.js';
import { customers, gameResults } from '../db/schema.js';
import { DB } from '../db/token.js';
import { PointsService } from '../orders/points.service.js';

const finishSchema = z.object({ obstacles: z.int().min(0).max(10_000) });
/** Room for timer rounding and slightly fast clocks. */
const TOLERANCE = 0.9;

@Controller('game')
@UseGuards(RegisteredGuard)
export class GameController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(PointsService) private readonly points: PointsService,
  ) {}

  @Get('stats')
  async stats(@CurrentCustomer() customer: Customer): Promise<{ best: number }> {
    const [row] = await this.db
      .select({ best: max(gameResults.obstacles) }).from(gameResults).where(eq(gameResults.customerId, customer.id));
    return { best: row?.best ?? 0 };
  }

  @Post('start')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  async start(@CurrentCustomer() customer: Customer): Promise<{ id: string }> {
    const [game] = await this.db
      .insert(gameResults).values({ customerId: customer.id }).returning({ id: gameResults.id });
    return game!;
  }

  @Post(':id/finish')
  @HttpCode(200)
  async finish(
    @CurrentCustomer() customer: Customer,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(finishSchema)) { obstacles }: z.infer<typeof finishSchema>,
  ): Promise<{ awarded: number }> {
    return this.db.transaction(async (tx) => {
      // Locking the customer keeps two games finishing together from passing the cap.
      const [owner] = await tx.select().from(customers).where(eq(customers.id, customer.id)).for('update');
      const [game] = await tx
        .select()
        .from(gameResults)
        .where(and(eq(gameResults.id, id), eq(gameResults.customerId, customer.id), isNull(gameResults.finishedAt)));
      if (!game) throw fail(HttpStatus.CONFLICT, 'game_already_saved');

      const finishedAt = new Date();
      if (finishedAt.getTime() - game.startedAt.getTime() < minGameDuration(obstacles) * TOLERANCE) {
        throw fail(HttpStatus.UNPROCESSABLE_ENTITY, 'game_too_fast');
      }
      const awarded = gameReward(obstacles, owner!.gamePointsTotal);
      await tx.update(gameResults).set({ finishedAt, obstacles, points: awarded }).where(eq(gameResults.id, id));
      if (awarded > 0) {
        await tx
          .update(customers)
          .set({ gamePointsTotal: sql`${customers.gamePointsTotal} + ${awarded}` })
          .where(eq(customers.id, customer.id));
        await this.points.change(tx, { customerId: customer.id, amount: awarded, reason: 'game' });
      }
      return { awarded };
    });
  }
}
