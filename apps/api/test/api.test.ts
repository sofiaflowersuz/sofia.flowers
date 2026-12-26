import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { AdminOrder, CreateOrderInput, Order, OrderStatus, Page, PointsEntry, Product, SessionInfo } from '@sofia/shared';
import { availableDates } from '@sofia/shared';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { connect, type Connection } from '../src/db/database.js';

let connection: Connection;
let app: NestExpressApplication;
let base: string;

beforeAll(async () => {
  connection = await connect(undefined);
  await connection.migrate();
  const config = readConfig({ DEV_LOGIN: '1', ADMIN_EMAILS: 'boss@example.com' });
  app = await createApp(config, connection.db, true);
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
});

afterAll(async () => {
  await app?.close();
  await connection?.close();
});

let visitor = 0;

/** A browser of its own: it keeps its cookie, and has its own address for the rate limiter. */
class Client {
  private cookie = '';
  private readonly ip = `10.0.${++visitor >> 8}.${visitor & 255}`;

  async send<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T }> {
    const response = await fetch(base + path, {
      method,
      redirect: 'manual',
      headers: { 'content-type': 'application/json', cookie: this.cookie, 'x-forwarded-for': this.ip },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) if (/^sofia_(session|staff)=/.test(line)) this.cookie = line.split(';')[0]!;
    const text = await response.text();
    return { status: response.status, body: (text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : {}) as T };
  }

  async signIn(email: string, ref?: string): Promise<this> {
    expect((await this.send('POST', '/auth/dev', { email, ref })).status).toBe(204);
    return this;
  }

  async user() {
    return (await this.send<SessionInfo>('GET', '/auth/session')).body.user!;
  }
}

const admin = () => new Client().signIn('boss@example.com');
const newcomer = (ref?: string) => new Client().signIn(`${randomUUID()}@example.com`, ref);
async function customer(ref?: string) {
  const client = await newcomer(ref);
  expect((await client.send('PATCH', '/me', { name: 'Sinov', phone: '901234567' })).status).toBe(200);
  return client;
}

const CHEAP = 'osmon-pushti-buket'; // 300 000
const DEAR = 'sofia-fuksiya-savat'; // 990 000

function order(change: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    idempotencyKey: randomUUID(),
    items: [{ productId: CHEAP, quantity: 1 }],
    fulfillment: 'delivery',
    deliveryMethod: 'courier',
    slot: { date: availableDates(new Date())[1]!, start: '12:00', end: '15:00' },
    district: 'yunusobod',
    address: 'Amir Temur 1, 5',
    phone: '+998 90 123 45 67',
    isGift: false,
    surprise: false,
    pointsToUse: 0,
    expectedAmountDue: 325_000,
    ...change,
  };
}

async function deliver(id: string, boss: Client, steps: OrderStatus[] = ['preparing', 'on_the_way', 'delivered']) {
  for (const status of steps) expect((await boss.send('PATCH', `/admin/orders/${id}/status`, { status })).status).toBe(200);
}

async function give(client: Client, amount: number) {
  const { id } = await client.user();
  const result = await (await admin()).send('POST', `/admin/customers/${id}/adjust`, { amount, note: 'test' });
  expect(result.status).toBe(200);
}

describe('catalogue', () => {
  it('AC-1, AC-3: 13 flowers on the home page, points are 10 percent', async () => {
    const { body } = await new Client().send<Product[]>('GET', '/products');
    expect(body.filter((p) => p.onHome)).toHaveLength(13);
    for (const p of body) expect(p.points).toBe(p.price / 10);
    const sale = body.filter((p) => p.onSale);
    expect(sale.length).toBeGreaterThan(0);
    for (const p of sale) expect(p.oldPrice).toBeGreaterThan(p.price);
  });
});

describe('orders', () => {
  it('AC-4, AC-9: a guest pays cash, total is flowers plus delivery', async () => {
    const { status, body } = await new Client().send<Order>('POST', '/orders', order());
    expect(status).toBe(201);
    expect(body).toMatchObject({
      subtotal: 300_000, deliveryFee: 25_000, total: 325_000, amountDue: 325_000,
      paymentMethod: 'cash', status: 'accepted', pointsEarned: 0,
    });
    expect(body.number).toBeGreaterThan(1000);
  });

  it.each([
    ['courier above 600 000', { items: [{ productId: DEAR, quantity: 1 }], expectedAmountDue: 990_000 }, 0],
    ['courier at exactly 600 000', { items: [{ productId: CHEAP, quantity: 2 }], expectedAmountDue: 625_000 }, 25_000],
    ['express above 600 000', { items: [{ productId: DEAR, quantity: 1 }], deliveryMethod: 'express' as const, expectedAmountDue: 1_035_000 }, 45_000],
    ['pickup', { fulfillment: 'pickup' as const, district: undefined, address: undefined, expectedAmountDue: 300_000 }, 0],
  ])('AC-5: %s', async (_, change, fee) => {
    const { status, body } = await new Client().send<Order>('POST', '/orders', order(change));
    expect(status).toBe(201);
    expect(body.deliveryFee).toBe(fee);
  });

  it.each([
    ['no phone', { phone: '' }],
    ['a foreign phone', { phone: '+79001234567' }],
    ['delivery without an address', { address: ' ' }],
    ['delivery without a district', { district: undefined }],
    ['a district outside Tashkent', { district: 'samarqand' }],
    ['a pin outside Tashkent', { pin: { lat: 39.65, lng: 66.96 } }],
    ['a gift without the recipient phone', { isGift: true }],
    ['an empty cart', { items: [] }],
    ['a negative quantity', { items: [{ productId: CHEAP, quantity: -1 }] }],
    ['negative points', { pointsToUse: -5000, expectedAmountDue: 330_000 }],
  ])('AC-6, AC-7, AC-8: refuses %s', async (_, change) => {
    expect((await new Client().send('POST', '/orders', order(change))).status).toBe(400);
  });

  it('refuses a price the customer did not see, a past slot and an unknown product', async () => {
    const client = new Client();
    expect((await client.send('POST', '/orders', order({ expectedAmountDue: 1 }))).body).toEqual({ code: 'price_changed' });
    expect((await client.send('POST', '/orders', order({ slot: { date: '2020-01-01', start: '12:00', end: '13:00' } }))).body)
      .toEqual({ code: 'slot_unavailable' });
    expect((await client.send('POST', '/orders', order({ items: [{ productId: 'nope', quantity: 1 }] }))).body)
      .toEqual({ code: 'product_unavailable' });
  });

  it('keeps gift details for the admin and drops them when it is not a gift', async () => {
    const boss = await admin();
    const gift = { recipientName: 'Lola', recipientPhone: '901112233', surprise: true };
    const a = await new Client().send<Order>('POST', '/orders', order({ ...gift, isGift: true }));
    const b = await new Client().send<Order>('POST', '/orders', order({ ...gift, isGift: false }));
    const { items } = (await boss.send<Page<AdminOrder>>('GET', '/admin/orders')).body;
    expect(items.find((o) => o.id === a.body.id)).toMatchObject({ recipientName: 'Lola', recipientPhone: '+998901112233', surprise: true });
    expect(items.find((o) => o.id === b.body.id)).toMatchObject({ recipientName: null, recipientPhone: null, surprise: false });
  });

  it('sending the same order again, even at the same moment, creates one order and spends points once', async () => {
    const client = await customer();
    await give(client, 50_000);
    const same = order({ pointsToUse: 25_000, expectedAmountDue: 300_000 });
    const results = await Promise.all([1, 2, 3].map(() => client.send<Order>('POST', '/orders', same)));
    expect(new Set(results.map((r) => r.body.number)).size).toBe(1);
    expect((await client.user()).points).toBe(25_000);
  });
});

describe('points', () => {
  it('AC-10: points can pay for everything, delivery included', async () => {
    const client = await customer();
    await give(client, 345_000);
    const { status, body } = await client.send<Order>('POST', '/orders',
      order({ deliveryMethod: 'express', pointsToUse: 345_000, expectedAmountDue: 0 }));
    expect(status).toBe(201);
    expect(body).toMatchObject({ amountDue: 0, paymentMethod: 'points' });
    expect((await client.user()).points).toBe(0);
  });

  it('cannot spend more than the balance, more than the total, or without signing in', async () => {
    const client = await customer();
    await give(client, 1_000);
    const spend = order({ pointsToUse: 2_000, expectedAmountDue: 323_000 });
    expect((await client.send('POST', '/orders', spend)).body).toEqual({ code: 'not_enough_points' });
    expect((await client.send<Page<Order>>('GET', '/me/orders')).body.items).toHaveLength(0);
    expect((await client.send('POST', '/orders', order({ pointsToUse: 400_000, expectedAmountDue: 0 }))).status).toBe(409);
    expect((await new Client().send('POST', '/orders', spend)).status).toBe(401);
  });

  it('two orders at once cannot spend the same points', async () => {
    const client = await customer();
    await give(client, 100_000);
    const results = await Promise.all([1, 2].map(() =>
      client.send('POST', '/orders', order({ pointsToUse: 100_000, expectedAmountDue: 225_000 }))));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await client.user()).points).toBe(0);
  });

  it('AC-12: points arrive only when the order is delivered, and only once', async () => {
    const client = await customer();
    const boss = await admin();
    const { body } = await client.send<Order>('POST', '/orders',
      order({ items: [{ productId: DEAR, quantity: 2 }], expectedAmountDue: 1_980_000 }));
    await deliver(body.id, boss, ['preparing', 'on_the_way']);
    expect((await client.user()).points).toBe(0);
    await deliver(body.id, boss, ['delivered']);
    expect((await client.user()).points).toBe(198_000);
    expect((await boss.send('PATCH', `/admin/orders/${body.id}/status`, { status: 'delivered' })).status).toBe(409);
    expect((await client.user()).points).toBe(198_000);
  });

  it('the ledger always adds up to the balance', async () => {
    const { rows } = (await connection.db.execute(sql`
      select c.id from customers c left join points_ledger l on l.customer_id = c.id
      group by c.id having c.points_balance <> coalesce(sum(l.amount), 0)`)) as unknown as { rows: unknown[] };
    expect(rows).toEqual([]);
  });
});

describe('AC-14: referrals', () => {
  it('pays 5000 once, after the friend’s first order is delivered', async () => {
    const boss = await admin();
    const host = await customer();
    const friend = await customer((await host.user()).referralCode);
    expect((await host.user()).points).toBe(0);
    const first = await friend.send<Order>('POST', '/orders', order());
    expect((await host.user()).points).toBe(0);
    await deliver(first.body.id, boss);
    expect((await host.user()).points).toBe(5_000);
    const second = await friend.send<Order>('POST', '/orders', order());
    await deliver(second.body.id, boss);
    expect((await host.user()).points).toBe(5_000);

    const { items } = (await host.send<Page<PointsEntry>>('GET', '/me/points')).body;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ reason: 'referral', amount: 5_000, orderNumber: null });
  });

  it('ignores a code used by someone already registered', async () => {
    const boss = await admin();
    const host = await customer();
    const email = `${randomUUID()}@example.com`;
    await new Client().signIn(email);
    const old = await new Client().signIn(email, (await host.user()).referralCode);
    const placed = await old.send<Order>('POST', '/orders', order());
    await deliver(placed.body.id, boss);
    expect((await host.user()).points).toBe(0);
  });
});

describe('AC-13: game', () => {
  async function play(client: Client, obstacles: number, secondsAgo = 60) {
    const { id } = (await client.send<{ id: string }>('POST', '/game/start')).body;
    await connection.db.execute(sql`update game_results set started_at = now() - make_interval(secs => ${secondsAgo}) where id = ${id}`);
    return { id, result: await client.send<{ awarded?: number; code?: string }>('POST', `/game/${id}/finish`, { obstacles }) };
  }

  it('4 obstacles earn 1000, 3 earn nothing', async () => {
    const client = await customer();
    expect((await play(client, 3)).result.body.awarded).toBe(0);
    expect((await play(client, 4)).result.body.awarded).toBe(1_000);
    expect((await client.user()).points).toBe(1_000);
    expect((await client.send('GET', '/game/stats')).body).toEqual({ best: 4 });
  });

  it('refuses a game saved twice, finished impossibly fast, or belonging to someone else', async () => {
    const client = await customer();
    const { id } = await play(client, 4);
    expect((await client.send('POST', `/game/${id}/finish`, { obstacles: 4 })).body).toEqual({ code: 'game_already_saved' });
    expect((await play(client, 4, 1)).result.body.code).toBe('game_too_fast');
    const started = (await client.send<{ id: string }>('POST', '/game/start')).body.id;
    expect((await (await customer()).send('POST', `/game/${started}/finish`, { obstacles: 0 })).status).toBe(409);
    expect((await new Client().send('POST', '/game/start')).status).toBe(401);
  });

  it('stops paying at 25 000 for the account', async () => {
    const client = await customer();
    for (let i = 0; i < 25; i++) await play(client, 4);
    expect((await client.user()).points).toBe(25_000);
    expect((await play(client, 9)).result.body.awarded).toBe(0);
    expect((await client.user()).points).toBe(25_000);
  });
});

describe('access', () => {
  it('admin pages are closed to guests and customers', async () => {
    const client = await customer();
    for (const path of ['/admin/orders', '/admin/customers']) {
      expect((await new Client().send('GET', path)).status).toBe(401);
      expect((await client.send('GET', path)).status).toBe(403);
    }
    const { id } = await client.user();
    expect((await client.send('POST', `/admin/customers/${id}/adjust`, { amount: 1, note: 'x' })).status).toBe(403);
  });

  it('a customer sees only their own orders', async () => {
    const one = await customer();
    const two = await customer();
    await one.send('POST', '/orders', order());
    expect((await one.send<Page<Order>>('GET', '/me/orders')).body.items).toHaveLength(1);
    expect((await two.send<Page<Order>>('GET', '/me/orders')).body.items).toHaveLength(0);
  });

  it('signing out ends the session', async () => {
    const client = await customer();
    expect((await client.send('POST', '/auth/logout')).status).toBe(204);
    expect(await client.user()).toBeNull();
  });

  it('the developer sign-in does not exist in production', () => {
    const production = { NODE_ENV: 'production', DEV_LOGIN: '1', DATABASE_URL: 'x', APP_URL: 'https://example.com' };
    expect(readConfig(production).devLogin).toBe(false);
    expect(() => readConfig({ NODE_ENV: 'production' })).toThrow();
  });

  it('admin can search customers, and adjusting cannot make a balance negative', async () => {
    const boss = await admin();
    const client = await customer();
    const { id, email } = await client.user();
    const found = await boss.send<Page<{ id: string }>>('GET', `/admin/customers?q=${encodeURIComponent(email)}`);
    expect(found.body.items.map((c) => c.id)).toEqual([id]);
    expect((await boss.send('POST', `/admin/customers/${id}/adjust`, { amount: -1, note: 'x' })).body).toEqual({ code: 'not_enough_points' });
  });
});

describe('AC-15: Google sign-in', () => {
  it('says so when Google is not configured', async () => {
    expect((await new Client().send('GET', '/auth/google')).body).toEqual({ code: 'google_not_configured' });
  });

  it('refuses a callback that this browser did not start', async () => {
    const response = await fetch(`${base}/auth/google/callback?code=abc&state=forged`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('http://localhost:5173/kabinet?kirish=xato');
  });
});

describe('staff of the admin panel', () => {
  const login = async (name: string, password: string) => {
    const client = new Client();
    return { client, status: (await client.send('POST', '/staff/login', { login: name, password })).status };
  };

  it('an owner adds an admin, who can work but cannot manage staff', async () => {
    const boss = await admin();
    const added = await boss.send<{ password: string }>('POST', '/admin/staff', { login: 'Malika', name: 'Malika' });
    expect(added.status).toBe(201);
    expect((await boss.send('POST', '/admin/staff', { login: 'malika', name: 'X' })).body).toEqual({ code: 'login_taken' });
    expect((await login('malika', 'wrong')).status).toBe(401);
    expect((await login('nobody', added.body.password)).status).toBe(401);

    const { client, status } = await login('malika', added.body.password);
    expect(status).toBe(204);
    const info = (await client.send<SessionInfo>('GET', '/auth/session')).body;
    expect(info).toMatchObject({ user: null, admin: { name: 'Malika', owner: false, staff: true } });
    expect((await client.send('GET', '/admin/orders')).status).toBe(200);
    expect((await client.send('GET', '/admin/staff')).body).toEqual({ code: 'owner_only' });
    expect((await client.send('POST', '/admin/staff', { login: 'friend', name: 'F' })).status).toBe(403);

    const list = (await boss.send<{ id: string; login: string }[]>('GET', '/admin/staff')).body;
    expect(JSON.stringify(list)).not.toContain('assword');
    const id = list.find((m) => m.login === 'malika')!.id;
    const fresh = await boss.send<{ password: string }>('POST', `/admin/staff/${id}/password`);
    expect((await client.send('GET', '/admin/orders')).status).toBe(401);
    expect((await login('malika', added.body.password)).status).toBe(401);
    const again = await login('malika', fresh.body.password);
    expect(again.status).toBe(204);
    expect((await boss.send('DELETE', `/admin/staff/${id}`)).status).toBe(204);
    expect((await again.client.send('GET', '/admin/orders')).status).toBe(401);
  });

  it('guests and customers cannot reach staff routes, and signing out ends the session', async () => {
    expect((await new Client().send('GET', '/admin/staff')).status).toBe(401);
    expect((await (await customer()).send('POST', '/admin/staff', { login: 'evil', name: 'E' })).status).toBe(403);
    const boss = await admin();
    const { password } = (await boss.send<{ password: string }>('POST', '/admin/staff', { login: 'jasur', name: 'Jasur' })).body;
    const { client } = await login('jasur', password);
    expect((await client.send('POST', '/staff/logout')).status).toBe(204);
    expect((await client.send('GET', '/admin/orders')).status).toBe(401);
  });

  it('slows down password guessing', async () => {
    const client = new Client();
    const codes = [];
    for (let i = 0; i < 11; i++) codes.push((await client.send('POST', '/staff/login', { login: 'jasur', password: 'x' })).status);
    expect(codes.slice(0, 10).every((c) => c === 401)).toBe(true);
    expect(codes[10]).toBe(429);
  });
});

describe('products in the admin panel', () => {
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const input = { nameUz: 'Sinov gul', nameRu: 'Тест', category: 'roses', price: 123_000, oldPrice: null, descriptionUz: '15 ta atirgul', descriptionRu: '', pointsPercent: 20, image: '/bouquets/osmon-pushti-buket.webp', available: true, onSale: false, onHome: true };
  const shop = async () => (await new Client().send<Product[]>('GET', '/products')).body;

  it('adds, changes and hides a flower, and keeps it through the next migration', async () => {
    const boss = await admin();
    const added = await boss.send<Product>('POST', '/admin/products', input);
    expect(added.status).toBe(201);
    expect((await shop())[0]).toMatchObject({ id: added.body.id, price: 123_000, points: 24_600, descriptionUz: '15 ta atirgul' });
    const path = `/admin/products/${added.body.id}`;
    expect((await boss.send('PUT', path, { ...input, price: 150_000, oldPrice: 200_000, onSale: true })).body).toMatchObject({ price: 150_000, oldPrice: 200_000, onSale: true });

    const [seed] = (await boss.send<Product[]>('GET', '/admin/products')).body.filter((p) => p.id === 'moviy-krem-buket');
    await boss.send('PUT', '/admin/products/moviy-krem-buket', { ...input, nameUz: 'Boshqa nom', price: 310_000 });
    await connection.migrate();
    expect((await shop()).find((p) => p.id === 'moviy-krem-buket')).toMatchObject({ nameUz: 'Boshqa nom', price: 310_000 });
    const { nameUz, nameRu, category, price, oldPrice, descriptionUz, descriptionRu, image, onSale, onHome } = seed!;
    await boss.send('PUT', '/admin/products/moviy-krem-buket', { nameUz, nameRu, category, price, oldPrice, descriptionUz, descriptionRu, pointsPercent: 10, image, onSale, onHome, available: true });

    await boss.send('PUT', path, { ...input, available: false });
    expect((await shop()).some((p) => p.id === added.body.id)).toBe(false);
  });

  it('refuses bad values and people who are not admins', async () => {
    const boss = await admin();
    for (const bad of [{ price: 0 }, { price: 1.5 }, { pointsPercent: 101 }, { descriptionUz: 'x'.repeat(1001) }, { oldPrice: 100_000 }, { nameUz: ' ' }, { category: 'x' }, { image: 'https://evil.example/a.png' }]) {
      expect((await boss.send('POST', '/admin/products', { ...input, ...bad })).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await boss.send('POST', '/admin/products', { ...input, image: `/api/images/${randomUUID()}` })).body).toEqual({ code: 'bad_image' });
    expect((await boss.send('PUT', '/admin/products/yoq', input)).status).toBe(404);
    expect((await new Client().send('POST', '/admin/products', input)).status).toBe(401);
    expect((await (await customer()).send('PUT', '/admin/products/moviy-krem-buket', input)).status).toBe(403);
  });

  it('stores a photo and serves it unchanged, but not other files', async () => {
    const login = await fetch(`${base}/auth/dev`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'boss@example.com' }) });
    const cookie = login.headers.getSetCookie()[0]!.split(';')[0]!;
    const upload = (body: Buffer<ArrayBuffer>, type: string, headers = { cookie }) => fetch(`${base}/admin/images`, { method: 'POST', headers: { ...headers, 'content-type': type }, body });
    const stored = await upload(PNG, 'image/png');
    expect(stored.status).toBe(201);
    const { image } = (await stored.json()) as { image: string };
    const served = await fetch(base.replace('/api', '') + image);
    expect(served.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await served.arrayBuffer()).equals(PNG)).toBe(true);
    expect((await upload(PNG, 'image/webp')).status).toBe(201);
    expect((await upload(Buffer.from('<script>alert(1)</script>'), 'image/png')).status).toBe(400);
    expect((await upload(PNG, 'image/png', { cookie: '' })).status).toBe(401);

    // Unused photos go away after a day, used ones stay.
    const boss = await admin();
    const used = await boss.send<Product>('POST', '/admin/products', { ...input, image, available: false });
    expect(used.status).toBe(201);
    await connection.db.execute(sql`update product_images set created_at = now() - interval '2 days'`);
    await upload(PNG, 'image/png');
    const left = (await connection.db.execute(sql`select id from product_images`)) as unknown as { rows: unknown[] };
    expect(left.rows).toHaveLength(2);
    expect((await fetch(base.replace('/api', '') + image)).status).toBe(200);
  });
});

describe('bonuses for following the shop', () => {
  it('pays 1000 for each network once, even when asked twice at the same moment', async () => {
    const client = await customer();
    const both = await Promise.all([client.send('POST', '/bonuses/instagram'), client.send('POST', '/bonuses/instagram')]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await client.send('POST', '/bonuses/telegram')).body).toEqual({ awarded: 1_000 });
    expect((await client.send('POST', '/bonuses/telegram')).body).toEqual({ code: 'bonus_taken' });
    expect((await client.user()).points).toBe(2_000);
    expect((await client.send<{ taken: string[] }>('GET', '/bonuses')).body.taken.sort()).toEqual(['instagram', 'telegram']);
    expect((await client.send<Page<PointsEntry>>('GET', '/me/points')).body.items.map((e) => e.reason)).toEqual(['telegram', 'instagram']);
  });

  it('refuses other networks and guests', async () => {
    expect((await (await customer()).send('POST', '/bonuses/facebook')).status).toBe(400);
    expect((await new Client().send('POST', '/bonuses/telegram')).status).toBe(401);
  });
});

describe('registration', () => {
  it('needs a phone number: without one nothing is saved and no points are given', async () => {
    const client = await newcomer();
    for (const phone of ['', '90123', undefined]) expect((await client.send('PATCH', '/me', { name: 'Ali', phone })).status).toBe(400);
    expect(await client.user()).toMatchObject({ phone: null });
    for (const path of ['/bonuses/telegram', '/game/start']) {
      expect(await client.send('POST', path)).toMatchObject({ status: 403, body: { code: 'phone_required' } });
    }
    expect((await client.send('PATCH', '/me', { name: 'Ali', phone: '90 123 45 67' })).body).toMatchObject({ phone: '+998901234567' });
    expect((await client.send('POST', '/bonuses/telegram')).status).toBe(200);
    expect((await client.send('PATCH', '/me', { name: 'Ali', phone: '' })).status).toBe(400);
  });

  it('is finished by the number given with an order', async () => {
    const client = await newcomer();
    const placed = await client.send<Order>('POST', '/orders', order());
    expect(placed.status).toBe(201);
    expect((await client.user()).phone).toBe('+998901234567');
  });
});
