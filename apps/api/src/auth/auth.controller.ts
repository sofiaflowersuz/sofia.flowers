import { timingSafeEqual } from 'node:crypto';
import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post, Query, Req, Res } from '@nestjs/common';
import type { SessionInfo } from '@sofia/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { readCookie } from '../common/cookies.js';
import { fail, ZodPipe } from '../common/http.js';
import { CONFIG, type Config } from '../config.js';
import { GoogleService } from './google.service.js';
import { SessionService } from './session.service.js';
import { StaffService } from './staff.service.js';

const FLOW_COOKIE = 'sofia_oauth';
const RETURN_PATHS = ['/kabinet', '/savat', '/bonuslar', '/admin'] as const;

const refSchema = z.string().regex(/^[0-9a-f]{10}$/).optional().catch(undefined);
const startSchema = z.object({ ref: refSchema, returnTo: z.enum(RETURN_PATHS).catch('/kabinet') });
const flowSchema = startSchema.extend({ state: z.string(), verifier: z.string() });
const callbackSchema = z.object({ code: z.string().optional().catch(undefined), state: z.string().optional().catch(undefined) });
const devSchema = z.object({ email: z.email().max(200), name: z.string().max(80).optional(), ref: refSchema });

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(StaffService) private readonly staff: StaffService,
    @Inject(GoogleService) private readonly google: GoogleService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  @Get('session')
  async session(@Req() req: Request): Promise<SessionInfo> {
    const customer = await this.sessions.current(req);
    const admin = await this.staff.admin(req, customer);
    return {
      admin: admin && { name: admin.name, owner: admin.owner, staff: admin.staff },
      user: customer && this.sessions.toUser(customer),
      googleEnabled: this.google.enabled,
      devLogin: this.config.devLogin,
    };
  }

  @Get('google')
  start(@Query(new ZodPipe(startSchema)) query: z.infer<typeof startSchema>, @Res() res: Response): void {
    if (!this.google.enabled) throw fail(HttpStatus.SERVICE_UNAVAILABLE, 'google_not_configured');
    const { url, state, verifier } = this.google.start();
    res.cookie(FLOW_COOKIE, JSON.stringify({ ...query, state, verifier }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.production,
      path: '/api/auth',
      maxAge: 10 * 60 * 1000,
    });
    res.redirect(url);
  }

  @Get('google/callback')
  async callback(
    @Query(new ZodPipe(callbackSchema)) query: z.infer<typeof callbackSchema>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const flow = this.readFlow(req);
    res.clearCookie(FLOW_COOKIE, { path: '/api/auth' });
    const trusted = this.google.enabled && flow && query.code && query.state && sameText(query.state, flow.state);
    const identity = trusted ? await this.google.exchange(query.code!, flow.verifier) : null;
    if (!identity || !flow) {
      res.redirect(`${this.config.appUrl}/kabinet?kirish=xato`);
      return;
    }
    await this.sessions.signIn(res, identity, flow.ref);
    res.redirect(this.config.appUrl + flow.returnTo);
  }

  /** Sign-in without Google for local work and tests. `devLogin` is always false in production. */
  @Post('dev')
  @HttpCode(204)
  async dev(
    @Body(new ZodPipe(devSchema)) body: z.infer<typeof devSchema>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    if (!this.config.devLogin) throw fail(HttpStatus.NOT_FOUND, 'not_found');
    const email = body.email.toLowerCase();
    await this.sessions.signIn(res, { googleId: `dev:${email}`, email, name: body.name ?? null }, body.ref);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.sessions.signOut(req, res);
  }

  private readFlow(req: Request): z.infer<typeof flowSchema> | null {
    try {
      return flowSchema.parse(JSON.parse(readCookie(req, FLOW_COOKIE) ?? ''));
    } catch {
      return null;
    }
  }
}
