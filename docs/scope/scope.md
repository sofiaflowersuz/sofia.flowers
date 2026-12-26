# Scope: Sofia Flowers

Toshkentdagi gul do'koni uchun veb do'kon. Mijoz telefonidan gul tanlaydi, buyurtma beradi va ball yig'adi.

**Build approach:** Journey (har bosqichda mijozning to'liq yo'li ishlaydi).
**Workflow:** Beta (develop, keyin check verify, keyin test).

Asos hujjat: [docs/docs.md](../docs.md). Qabul mezonlari (AC-1 … AC-17) o'sha yerda.

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 1 | Stack & architecture | Foundation | in-progress |
| 2 | Catalog & promotions | Slice 1 | in-progress |
| 3 | Cart & checkout | Slice 1 | in-progress |
| 4 | Account & points | Slice 2 | in-progress |
| 5 | Free points game | Slice 2 | in-progress |
| 6 | Referrals | Slice 2 | in-progress |
| 7 | Admin orders & customers | Slice 2 | in-progress |

## Foundations

### 1. Stack & architecture · in-progress
NestJS API, React sayt va PostgreSQL bitta repoda. Vercel'da bitta domenda ishlaydi.
**Done when:** loyiha lokalda ishga tushadi, build va testlar o'tadi, Vercel'ga joylangan.
- [x] Decide the stack (spec): `/architect stack & architecture`
- [ ] Build it: `/develop stack & architecture`
   - [x] Repo, baza sxemasi va migratsiya
   - [x] Vercel build lokalda tekshirilgan
   - [ ] Haqiqiy baza va Google kalitlari bilan joylangan
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `./`

## Slice 1: Buyurtma berish

### 2. Catalog & promotions · in-progress
Bugungi gullar, narx filtri, ball belgisi va aksiya bo'limi.
**Done when:** AC-1, AC-2, AC-3 bajariladi.
- [x] Design it (spec): `/architect catalog & promotions`
- [x] Build it: `/develop catalog & promotions`
- [ ] Verify it: `/check verify catalog & promotions`
- [x] Test it: `/test catalog & promotions`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/web/src/pages/Catalog.tsx`

### 3. Cart & checkout · in-progress
Savat, yetkazish yoki olib ketish, vaqt, manzil, sovg'a va to'lov.
**Done when:** AC-4 … AC-11, AC-16 bajariladi.
- [x] Design it (spec): `/architect cart & checkout`
- [x] Build it: `/develop cart & checkout`
- [ ] Verify it: `/check verify cart & checkout`
- [x] Test it: `/test cart & checkout`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/web/src/pages/cart/`, `apps/api/src/orders/`

## Slice 2: Ball va boshqaruv

### 4. Account & points · in-progress
Google orqali kirish, ball balansi, buyurtmalar tarixi.
**Done when:** AC-12, AC-15 bajariladi.
- [x] Design it (spec): `/architect account & points`
- [x] Build it: `/develop account & points`
- [ ] Verify it: `/check verify account & points`
- [x] Test it: `/test account & points`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/api/src/auth/`, `apps/web/src/pages/Account.tsx`

### 5. Free points game · in-progress
Qush gullar orasidan uchadi, 4 ta to'siq uchun 1000 ball.
**Done when:** AC-13 bajariladi.
- [x] Design it (spec): `/architect free points game`
- [x] Build it: `/develop free points game`
- [ ] Verify it: `/check verify free points game`
- [x] Test it: `/test free points game`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/web/src/game/`, `apps/api/src/game/`

### 6. Referrals · in-progress
Do'st taklif qilgan mijozga 5000 ball.
**Done when:** AC-14 bajariladi.
- [x] Design it (spec): `/architect referrals`
- [x] Build it: `/develop referrals`
- [ ] Verify it: `/check verify referrals`
- [x] Test it: `/test referrals`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/api/src/orders/`, `apps/api/src/auth/`

### 7. Admin orders & customers · in-progress
Buyurtma holatini yuritish, mijoz ballini qo'lda tuzatish.
**Done when:** admin buyurtmani yetkazildi holatiga o'tkaza oladi, oddiy mijoz panelga kira olmaydi.
- [x] Design it (spec): `/architect admin orders & customers`
- [x] Build it: `/develop admin orders & customers`
- [ ] Verify it: `/check verify admin orders & customers`
- [x] Test it: `/test admin orders & customers`
Spec [0001](../specs/0001-sofia-flowers-shop.md) · code in `apps/api/src/admin/`, `apps/web/src/pages/admin/`

## Deferred
- **Click / Payme**: merchant ulangandan keyin · needs a decision
- **Admin product editing**: qilindi (qo'shish, tahrirlash, rasm, sotuvdan olish). Qoldi: tartibni o'zgartirish
- **Product details**: tavsif maydoni bor, adminlar panelda yozadi, kartada "Batafsil" ostida ochiladi
- **Notifications**: hozircha yo'q, buyurtma telefon orqali tasdiqlanadi
