# Sofia Flowers

Toshkentdagi gul do'koni uchun veb do'kon. Talablar: `docs/docs.md`. Qarorlar va taxminlar: `docs/specs/0001-sofia-flowers-shop.md`. Reja: `docs/scope/scope.md`.

## Tuzilma

- `packages/shared`: narx, yetkazish, ball, vaqt va o'yin qoidalari. Server ham, sayt ham shu yerdan oladi. Qoidani boshqa joyda takrorlamang.
- `apps/api`: NestJS. `src/db/schema.ts` baza sxemasi, `src/db/catalog.ts` bo'sh bazaning boshlang'ich mahsulotlari, keyin ular admin panelda tahrirlanadi (`src/products/admin-products.controller.ts`). Yuklangan rasmlar `product_images` jadvalida.
- `apps/web`: React va Vite. Matnlar `src/lib/texts.ts`, ranglar `src/styles/tokens.css`, dizayn yo'nalishi `design.md`.
- `api/index.js`: Vercel kirish nuqtasi.

## Buyruqlar

- `npm run dev`: API (3001) va sayt (5173)
- `npm run typecheck` · `npm test` · `npm run e2e` (Chrome kerak)
- `npm run db:generate -- --name <nom>`: sxema o'zgargandan keyin migratsiya
- `npm run admin:create -- <login> "Ism"`: bosh admin yaratadi yoki parolini yangilaydi (parol `.data/` dagi faylga yoziladi)
- `npm run db:migrate`: haqiqiy bazaga migratsiya va katalogni qo'llash

## Qoidalar

- Ball balansi faqat `PointsService.change` orqali, tranzaksiya ichida o'zgaradi.
- Narx, ball va jami summani server hisoblaydi. Mijoz yuborgan qiymatga ishonilmaydi.
- Nest'da bog'liqliklar aniq token bilan ulanadi: `@Inject(Token)`. Dekorator metadata yoqilmagan.
- API'ni `tsx` bilan ishga tushirmang: u Nest yadrosini ikki marta yuklaydi. Kompilyatsiya qilib, Node bilan ishga tushiring.
- Admin huquqi faqat `StaffService.admin` da aniqlanadi. Admin paroli tanlanmaydi, server yaratadi.
- Vercel'ga API bitta faylga yig'ib joylanadi (`apps/api/bundle.mjs`), chunki u yerda `require()` ES modulni yuklay olmaydi.
- Kiruvchi ma'lumot zod sxemasi (`ZodPipe`) bilan tekshiriladi. Xatolar `{ code }` ko'rinishida, tarjimasi `texts.ts` dagi `errors` da.
- Har bir matn o'zbekcha va ruscha bo'ladi.

## Git

integration: off
