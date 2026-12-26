import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { StaffMember } from '@sofia/shared';
import { and, asc, desc, eq, gt, lt } from 'drizzle-orm';
import type { Request, Response } from 'express';
import { readCookie } from '../common/cookies.js';
import { fail } from '../common/http.js';
import { CONFIG, type Config } from '../config.js';
import type { Db } from '../db/database.js';
import { staff, staffSessions } from '../db/schema.js';
import { DB } from '../db/token.js';
import { type Customer, SessionService } from './session.service.js';

const COOKIE = 'sofia_staff';
const LIFETIME_MS = 14 * 24 * 60 * 60 * 1000;
const deriveKey = promisify<string, Buffer, number, Buffer>(scrypt);
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export interface Admin {
  id: string;
  name: string;
  owner: boolean;
  /** False for a customer who is an admin through ADMIN_EMAILS. */
  staff: boolean;
}

/** Passwords are always generated, never chosen, so none of them can be guessed. No look-alike characters. */
export function newPassword(): string {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789';
  const group = () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join('');
  return [group(), group(), group()].join('-');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await deriveKey(password, salt, 32)).toString('hex')}`;
}

async function matches(password: string, stored: string): Promise<boolean> {
  const [salt = '', key = ''] = stored.split(':');
  return timingSafeEqual(await deriveKey(password, Buffer.from(salt, 'hex'), 32), Buffer.from(key, 'hex'));
}

/** Compared against when the login does not exist, so both answers take the same time. */
const NOBODY = `${'0'.repeat(32)}:${'0'.repeat(64)}`;

@Injectable()
export class StaffService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(SessionService) private readonly customers: SessionService,
  ) {}

  /** The one place that decides who may use the admin panel. */
  async admin(req: Request, customer: Customer | null): Promise<Admin | null> {
    const token = readCookie(req, COOKIE);
    if (token) {
      const [row] = await this.db
        .select({ id: staff.id, name: staff.name, owner: staff.owner })
        .from(staffSessions)
        .innerJoin(staff, eq(staff.id, staffSessions.staffId))
        .where(and(eq(staffSessions.tokenHash, hashToken(token)), gt(staffSessions.expiresAt, new Date())));
      if (row) return { ...row, staff: true };
    }
    if (customer && this.customers.isAdmin(customer)) {
      return { id: customer.id, name: customer.name ?? customer.email, owner: true, staff: false };
    }
    return null;
  }

  async signIn(res: Response, login: string, password: string): Promise<void> {
    const [member] = await this.db.select().from(staff).where(eq(staff.login, login));
    const correct = await matches(password, member?.passwordHash ?? NOBODY);
    if (!member || !correct) throw fail(HttpStatus.UNAUTHORIZED, 'wrong_login');
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + LIFETIME_MS);
    await this.db.delete(staffSessions).where(lt(staffSessions.expiresAt, new Date()));
    await this.db.insert(staffSessions).values({ tokenHash: hashToken(token), staffId: member.id, expiresAt });
    res.cookie(COOKIE, token, { ...this.cookieOptions(), expires: expiresAt });
  }

  async signOut(req: Request, res: Response): Promise<void> {
    const token = readCookie(req, COOKIE);
    if (token) await this.db.delete(staffSessions).where(eq(staffSessions.tokenHash, hashToken(token)));
    res.clearCookie(COOKIE, this.cookieOptions());
  }

  list(): Promise<StaffMember[]> {
    return this.db
      .select({ id: staff.id, login: staff.login, name: staff.name, owner: staff.owner })
      .from(staff)
      .orderBy(desc(staff.owner), asc(staff.createdAt));
  }

  async add(login: string, name: string): Promise<string> {
    const password = newPassword();
    const [created] = await this.db
      .insert(staff)
      .values({ login, name, passwordHash: await hashPassword(password) })
      .onConflictDoNothing({ target: staff.login })
      .returning({ id: staff.id });
    if (!created) throw fail(HttpStatus.CONFLICT, 'login_taken');
    return password;
  }

  /** Owners are created and changed only from the command line, so no one can be locked out from the panel. */
  async resetPassword(id: string): Promise<string> {
    const password = newPassword();
    const passwordHash = await hashPassword(password);
    await this.db.transaction(async (tx) => {
      const [changed] = await tx.update(staff).set({ passwordHash }).where(and(eq(staff.id, id), eq(staff.owner, false))).returning({ id: staff.id });
      if (!changed) throw fail(HttpStatus.NOT_FOUND, 'not_found');
      await tx.delete(staffSessions).where(eq(staffSessions.staffId, id));
    });
    return password;
  }

  async remove(id: string): Promise<void> {
    const [gone] = await this.db.delete(staff).where(and(eq(staff.id, id), eq(staff.owner, false))).returning({ id: staff.id });
    if (!gone) throw fail(HttpStatus.NOT_FOUND, 'not_found');
  }

  private cookieOptions() {
    return { httpOnly: true, sameSite: 'strict', secure: this.config.production, path: '/api' } as const;
  }
}
