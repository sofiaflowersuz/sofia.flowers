import { HttpStatus, Injectable } from '@nestjs/common';
import type { PointsReason } from '@sofia/shared';
import { and, eq, sql } from 'drizzle-orm';
import { fail } from '../common/http.js';
import type { Tx } from '../db/database.js';
import { customers, pointsLedger } from '../db/schema.js';

@Injectable()
export class PointsService {
  /**
   * The only place a balance changes: balance and ledger move together inside the caller's
   * transaction, and the balance can never go below zero.
   */
  async change(
    tx: Tx,
    entry: { customerId: string; amount: number; reason: PointsReason; orderId?: string; note?: string },
  ): Promise<number> {
    const [updated] = await tx
      .update(customers)
      .set({ pointsBalance: sql`${customers.pointsBalance} + ${entry.amount}` })
      .where(and(eq(customers.id, entry.customerId), sql`${customers.pointsBalance} + ${entry.amount} >= 0`))
      .returning({ balance: customers.pointsBalance });
    if (!updated) throw fail(HttpStatus.CONFLICT, 'not_enough_points');
    await tx.insert(pointsLedger).values(entry);
    return updated.balance;
  }
}
