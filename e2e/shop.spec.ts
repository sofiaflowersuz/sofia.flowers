import { expect, type Page, test } from '@playwright/test';

const shots = process.env.SHOTS_DIR;
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
};

async function signIn(page: Page, email: string) {
  await page.goto('/kabinet');
  await page.getByLabel(/Lokal sinov/).fill(email);
  await page.getByRole('button', { name: 'Kirish' }).click();
  await expect(page.getByText('Ball balansi')).toBeVisible();
}

const add = (page: Page, name: string) => page.getByRole('button', { name: `Savatga: ${name}` }).click();

test('AC-1, AC-2: catalogue, points and the price filter', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('.card');
  await expect(cards).toHaveCount(13);
  await expect(cards.first()).toContainText('+99 000 ball');
  await shot(page, 'home');
  await page.getByRole('button', { name: '300 000 – 500 000' }).click();
  await expect(cards).toHaveCount(7);
  await page.getByRole('button', { name: '500 000 – 1 000 000' }).click();
  await expect(cards).toHaveCount(6);
  await page.getByRole('button', { name: '1 000 000 dan yuqori' }).click();
  await expect(page.getByText('Bu narxda hozircha gul yo‘q')).toBeVisible();
  await page.goto('/aksiya');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('−50%');
  await shot(page, 'sale');
});

test('a guest orders a surprise gift, and nothing is lost on refresh', async ({ page }) => {
  await page.goto('/');
  await add(page, '«Osmon & Pushti» Buket');
  await page.goto('/savat');
  await expect(page.getByRole('button', { name: /325 000 so‘m/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Click \/ Payme/ })).toBeDisabled();

  await page.getByLabel('Boshqa kishiga sovg‘a').check();
  await page.getByRole('button', { name: /Buyurtmani tasdiqlash/ }).click();
  await expect(page.getByText('Tumanni tanlang', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Manzilni kiriting')).toBeVisible();
  await expect(page.getByText('Raqamni to‘liq kiriting: 9 ta raqam')).toHaveCount(2);
  await expect(page.getByLabel('Tuman')).toBeFocused();
  await shot(page, 'cart-errors');

  await page.getByLabel('Tuman').selectOption('mirzo-ulugbek');
  await page.getByLabel('Ko‘cha, uy va xonadon').fill('Buyuk Ipak yo‘li 12, 7');
  await page.getByLabel('Telefon raqamingiz').fill('+998901234567');
  await page.getByLabel('Qabul qiluvchi telefoni').fill('931112233');
  await page.getByLabel('Syurpriz yetkazib berish').check();
  await page.getByRole('radio', { name: /Tezkor ekspress/ }).check();

  await page.reload();
  await expect(page.getByLabel('Telefon raqamingiz')).toHaveValue('90 123 45 67');
  await expect(page.getByLabel('Ko‘cha, uy va xonadon')).toHaveValue('Buyuk Ipak yo‘li 12, 7');
  await expect(page.getByLabel('Syurpriz yetkazib berish')).toBeChecked();

  await page.getByRole('button', { name: 'Buyurtmani tasdiqlash · 345 000 so‘m' }).click();
  await expect(page.getByRole('heading', { name: 'Buyurtma qabul qilindi' })).toBeVisible();
  await expect(page.getByRole('button', { name: /bekor/i })).toHaveCount(0);
  await shot(page, 'done');
  await page.reload();
  await expect(page.getByText(/Buyurtma № 1\d{3}/)).toBeVisible();
  await page.goto('/savat');
  await expect(page.getByText('Savatingiz bo‘sh')).toBeVisible();
});

test('points: earned on delivery, then pay for a whole order', async ({ page, browser }) => {
  await signIn(page, 'mijoz@example.com');
  await page.goto('/');
  await add(page, '«SOFIA» Fuksiya va Oq Savat');
  await page.goto('/savat');
  await page.getByRole('radio', { name: /Do‘kondan olib ketish/ }).check();
  await page.getByLabel('Telefon raqamingiz').fill('901234567');
  await page.getByRole('button', { name: /Buyurtmani tasdiqlash · 990 000/ }).click();
  const number = (await page.getByText(/Buyurtma № \d+/).textContent())!.replace(/\D/g, '');

  const admin = await browser.newPage();
  admin.on('dialog', (dialog) => void dialog.accept());
  await signIn(admin, 'boss@example.com');
  await admin.goto('/admin');
  const card = admin.locator('.admin-order', { hasText: `№ ${number}` });
  await card.getByRole('button', { name: /Tayyorlanmoqda/ }).click();
  await card.getByRole('button', { name: /Olib ketildi/ }).click();
  await expect(card.locator('.badge')).toHaveText('Olib ketildi');
  await shot(admin, 'admin');
  await admin.getByRole('button', { name: 'Mijozlar' }).click();
  const person = admin.locator('.admin-customer', { hasText: 'mijoz@example.com' });
  await expect(person).toContainText('99 000 ball');
  await person.getByRole('button', { name: 'Ballni tuzatish' }).click();
  await person.getByLabel(/Miqdor/).fill('300 000');
  await person.getByLabel('Sabab').fill('Sinov');
  await person.getByRole('button', { name: 'Qo‘llash' }).click();
  await expect(person).toContainText('399 000 ball');

  await page.goto('/kabinet');
  await expect(page.locator('.balance-value')).toHaveText('399 000 ball');
  await shot(page, 'account');
  await page.goto('/');
  await add(page, '«Osmon & Pushti» Buket');
  await page.goto('/savat');
  await page.getByRole('radio', { name: /Yetkazib berish/ }).check();
  await page.getByLabel('Tuman').selectOption('chilonzor');
  await page.getByLabel('Ko‘cha, uy va xonadon').fill('Bunyodkor 1');
  await page.getByLabel('Ball bilan to‘lash').check();
  await expect(page.getByText('To‘liq ball bilan to‘lanadi')).toBeVisible();
  await shot(page, 'cart-points');
  await page.getByRole('button', { name: 'Buyurtmani tasdiqlash · 0 so‘m' }).click();
  await expect(page.getByText('Ball bilan to‘landi')).toBeVisible();
  await page.goto('/kabinet');
  await expect(page.locator('.balance-value')).toHaveText('74 000 ball');
});

test('AC-13: flying past 4 obstacles and saving earns 1000 points', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await signIn(page, 'uchuvchi@example.com');
  await page.goto('/bepul');
  await page.getByRole('button', { name: 'O‘yinni boshlash' }).click();
  await expect(page.getByText('Uchish uchun bosing')).toBeVisible();
  const field = (await page.locator('canvas').boundingBox())!;
  const menu = (await page.locator('.tabs').boundingBox())!;
  const header = (await page.locator('.top').boundingBox())!;
  expect(field.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect(field.y + field.height).toBeLessThanOrEqual(menu.y);
  await page.locator('canvas').click();
  // Plays the way a person does, one press at a time, then lets the bird fall.
  await page.evaluate(() => new Promise<void>((resolve) => {
    const game = (window as unknown as { sofiaGame: { current: { y: number; velocity: number; passed: number; crashed: boolean; obstacles: { x: number; gapY: number }[] } } }).sofiaGame;
    const canvas = document.querySelector('canvas')!;
    const tick = () => {
      const g = game.current;
      if (g.crashed || g.passed >= 5) return resolve();
      const next = g.obstacles.find((o) => o.x + 58 > 76)!;
      if (g.y > next.gapY + 40 && g.velocity > -100) canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      requestAnimationFrame(tick);
    };
    tick();
  }));
  await shot(page, 'game');
  await page.getByRole('button', { name: 'Yakunlash va saqlash' }).click();
  await expect(page.getByRole('heading', { name: '+1 000 ball' })).toBeVisible();
  await page.goto('/kabinet');
  await expect(page.locator('.balance-value')).toHaveText('1 000 ball');
});

test('AC-17: no sideways scrolling at 360px in either language', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await add(page, '«Jumiliya» Oq-Pushti Atirgullar');
  for (const lang of ['uz', 'ru']) {
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    for (const path of ['/', '/aksiya', '/bepul', '/savat', '/kabinet', '/admin', '/buyurtma', '/yoq']) {
      await page.goto(path);
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      if (path === '/savat') await page.getByLabel(/Boshqa kishiga sovg‘a|Подарок другому/).check();
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra, `${lang} ${path}`).toBe(0);
      if (lang === 'ru' && path === '/savat') await shot(page, 'cart-ru-360');
    }
    await page.getByRole('button', { name: /Русский|O‘zbekcha/ }).click();
  }
});

test('the map places a pin', async ({ page }) => {
  // A stand-in tile keeps the test off OpenStreetMap's servers.
  await page.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dde6dd" stroke="#bbb"/></svg>' }));
  await page.goto('/');
  await add(page, '«Osmon & Pushti» Buket');
  await page.goto('/savat');
  await page.getByRole('button', { name: 'Xaritada belgilash' }).click();
  await page.locator('.leaflet-container').click({ position: { x: 150, y: 150 } });
  await expect(page.getByText('Joy xaritada belgilandi')).toBeVisible();
  await expect(page.locator('.map-pin')).toBeVisible();
});

test('desktop layout', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/');
  await add(page, '«Osmon & Pushti» Buket');
  await add(page, '«SOFIA» Fuksiya va Oq Savat');
  await shot(page, 'desktop-home');
  await page.goto('/savat');
  await expect(page.locator('.summary')).toBeVisible();
  await shot(page, 'desktop-cart');
  await page.goto('/kabinet');
  await expect(page.getByRole('heading', { name: 'Har buyurtmadan 10% ball' })).toBeVisible();
  await shot(page, 'desktop-signin');
});

test('the owner adds an admin, who signs in with a password', async ({ page, browser }) => {
  page.on('dialog', (dialog) => void dialog.accept());
  await signIn(page, 'boss@example.com');
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Adminlar' }).click();
  await page.getByLabel('Ismi').fill('Malika');
  await page.getByLabel('Login').fill('malika');
  await page.getByRole('button', { name: 'Admin qo‘shish' }).click();
  const password = (await page.locator('.issued-password').textContent())!;
  await shot(page, 'admin-staff');

  const staff = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await staff.goto('/admin');
  await staff.getByLabel('Login').fill('malika');
  await staff.getByLabel('Parol').fill('xato-parol');
  await staff.getByRole('button', { name: 'Kirish', exact: true }).click();
  await expect(staff.getByText('Login yoki parol noto‘g‘ri.')).toBeVisible();
  await shot(staff, 'admin-signin');
  await staff.getByLabel('Parol').fill(password);
  await staff.getByRole('button', { name: 'Kirish', exact: true }).click();
  await expect(staff.getByRole('button', { name: 'Buyurtmalar' })).toBeVisible();
  await expect(staff.getByRole('button', { name: 'Adminlar' })).toHaveCount(0);

  await page.getByRole('button', { name: 'O‘chirish: Malika' }).click();
  await expect(page.getByRole('button', { name: 'O‘chirish: Malika' })).toHaveCount(0);
  await staff.reload();
  await expect(staff.getByLabel('Parol')).toBeVisible();
});
