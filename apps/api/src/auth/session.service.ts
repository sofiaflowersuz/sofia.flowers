import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { SessionUser } from '@sofia/shared';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { readCookie } from '../common/cookies.js';
import { CONFIG, type Config } from '../config.js';
import type { Db, Tx } from '../db/database.js';
import { DB } from '../db/token.js';
import { customers, referrals, sessions } from '../db/schema.js';

const COOKIE = 'sofia_session';
const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export type Customer = typeof customers.$inferSelect;
export interface Identity {
  googleId: string;
  email: string;
  name: string | null;
}

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class SessionService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async current(req: Request): Promise<Customer | null> {
    const token = readCookie(req, COOKIE);
    if (!token) return null;
    const [row] = await this.db
      .select({ customer: customers })
      .from(sessions)
      .innerJoin(customers, eq(customers.id, sessions.customerId))
      .where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, new Date())));
    return row?.customer ?? null;
  }

  /** Finds or registers the customer, then opens a session. A referral counts only at registration. */
  async signIn(res: Response, identity: Identity, referralCode?: string): Promise<Customer> {
    const customer = await this.db.transaction(async (tx) => {
      const [existing] = await tx
        .update(customers)
        .set({ email: identity.email })
        .where(eq(customers.googleId, identity.googleId))
        .returning();
      return existing ?? this.register(tx, identity, referralCode);
    });

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + LIFETIME_MS);
    await this.db.delete(sessions).where(and(eq(sessions.customerId, customer.id), lt(sessions.expiresAt, new Date())));
    await this.db.insert(sessions).values({ tokenHash: hash(token), customerId: customer.id, expiresAt });
    res.cookie(COOKIE, token, { ...this.cookieOptions(), expires: expiresAt });
    return customer;
  }

  async signOut(req: Request, res: Response): Promise<void> {
    const token = readCookie(req, COOKIE);
    if (token) await this.db.delete(sessions).where(eq(sessions.tokenHash, hash(token)));
    res.clearCookie(COOKIE, this.cookieOptions());
  }

  isAdmin(customer: Customer): boolean {
    return this.config.adminEmails.includes(customer.email.toLowerCase());
  }

  toUser(customer: Customer): SessionUser {
    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      points: customer.pointsBalance,
      gamePoints: customer.gamePointsTotal,
      referralCode: customer.referralCode,
      isAdmin: this.isAdmin(customer),
    };
  }

  private async register(tx: Tx, identity: Identity, referralCode?: string): Promise<Customer> {
    const [created] = await tx
      .insert(customers)
      .values({ ...identity, referralCode: randomBytes(5).toString('hex') })
      .onConflictDoNothing({ target: customers.googleId })
      .returning();
    if (!created) {
      // Two sign-ins raced; the other one registered this account.
      const [other] = await tx.select().from(customers).where(eq(customers.googleId, identity.googleId));
      return other!;
    }
    if (referralCode) {
      const [referrer] = await tx.select().from(customers).where(eq(customers.referralCode, referralCode));
      if (referrer) await tx.insert(referrals).values({ referredId: created.id, referrerId: referrer.id });
    }
    return created;
  }

  private cookieOptions() {
    return { httpOnly: true, sameSite: 'lax', secure: this.config.production, path: '/' } as const;
  }
}
