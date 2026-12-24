import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { SessionInfo } from '@sofia/shared';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { connect, type Connection } from '../src/db/database.js';

const realFetch = globalThis.fetch;
let connection: Connection;
let app: NestExpressApplication;
let base: string;

beforeAll(async () => {
  connection = await connect(undefined);
  await connection.migrate();
  const config = readConfig({ GOOGLE_CLIENT_ID: 'client-1', GOOGLE_CLIENT_SECRET: 'secret' });
  app = await createApp(config, connection.db, true);
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
});
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  await app?.close();
  await connection?.close();
});

const good = {
  iss: 'https://accounts.google.com', aud: 'client-1', sub: '42', email: 'ali@example.com', email_verified: true,
  name: 'Ali', exp: Math.floor(Date.now() / 1000) + 3600,
};

/** Runs the whole redirect flow, with Google's token endpoint replaced by the given claims. */
async function signIn(claims: object) {
  const start = await realFetch(`${base}/auth/google?returnTo=/savat`, { redirect: 'manual' });
  const url = new URL(start.headers.get('location')!);
  expect(url.origin).toBe('https://accounts.google.com');
  expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:5173/api/auth/google/callback');
  const flow = start.headers.getSetCookie()[0]!.split(';')[0]!;

  const token = `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.x`;
  const google = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ id_token: token }));
  vi.stubGlobal('fetch', google);
  const back = await realFetch(`${base}/auth/google/callback?code=c&state=${url.searchParams.get('state')}`, {
    redirect: 'manual', headers: { cookie: flow },
  });
  const sent = google.mock.calls[0]![1].body as URLSearchParams;
  expect(sent.get('code_verifier')).toBeTruthy();
  const session = back.headers.getSetCookie().find((c) => c.startsWith('sofia_session='));
  return { location: back.headers.get('location'), session };
}

it('AC-15: signs the customer in and returns to the page they came from', async () => {
  const { location, session } = await signIn(good);
  expect(location).toBe('http://localhost:5173/savat');
  expect(session).toMatch(/HttpOnly/i);
  const info = (await (await realFetch(`${base}/auth/session`, { headers: { cookie: session!.split(';')[0]! } })).json()) as SessionInfo;
  expect(info.user).toMatchObject({ email: 'ali@example.com', name: 'Ali', points: 0, isAdmin: false });
});

it.each([
  ['another app’s token', { aud: 'someone-else' }],
  ['an unverified email', { email_verified: false }],
  ['an expired token', { exp: 1 }],
  ['another issuer', { iss: 'https://evil.example' }],
])('refuses %s', async (_, change) => {
  const { location, session } = await signIn({ ...good, ...change });
  expect(location).toBe('http://localhost:5173/kabinet?kirish=xato');
  expect(session).toBeUndefined();
});
