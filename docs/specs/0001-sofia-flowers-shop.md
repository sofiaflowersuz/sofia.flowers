# 0001. Sofia Flowers veb do'koni

**Date**: 2026-12-24
**Status**: Assumed
**Authorized by**: loyiha egasi ("hozircha bilganingcha bajar")

## Summary

Do'kon bitta repoda: NestJS API, React sayt va umumiy qoidalar paketi. Ma'lumotlar PostgreSQL'da turadi. Narx, yetkazish va ball hisobi faqat serverda yakunlanadi. Hujjatda ochiq qolgan joylar uchun quyidagi taxminlar qabul qilindi, egasi ularni tasdiqlashi kerak.

## Requirements

Qabul mezonlari AC-1 … AC-17 [docs/docs.md](../docs.md) 14-bo'limida.

## Assumptions to confirm

| # | Savol | Qabul qilingan yechim |
|---|---|---|
| A1 | O'yinda 4 ta to'siq ketma ketmi yoki jami? | Bitta parvozda 4 ta. To'siqqa urilsa o'yin tugaydi, shuning uchun ikkalasi bir xil. |
| A2 | Taklif balli qachon beriladi? | Do'stning birinchi buyurtmasi **yetkazilganda** (7.1 dagi umumiy qoida). Aks holda soxta buyurtma bilan ball yig'ish mumkin. |
| A3 | Aynan 600 000 so'mda yetkazish bepulmi? | Yo'q, faqat undan yuqorida (AC-5 matni bo'yicha). |
| A4 | Ball bilan to'langan buyurtmadan ball beriladimi? | Ha, gullar narxining 10 foizi to'liq (7.2 matni bo'yicha). |
| A5 | Ekspressni ball bilan to'lash mumkinmi? | Ha. |
| A6 | Kirmasdan buyurtma berish mumkinmi? | Ha, lekin ball yig'ilmaydi va sarflanmaydi. |
| A7 | Xarita yoki manzil? | Manzil matni majburiy (AC-7), xaritadagi nuqta qo'shimcha. |
| A8 | Vaqt oralig'i | 30 daqiqalik qadam, bugundan 14 kungacha. Tugash vaqti hozirdan kamida 30 daqiqa keyin. |
| A9 | Aksiya ko'rinishi | Yangi narx, ustidan chizilgan eski narx va foiz belgisi. |
| A10 | Baza | PostgreSQL. Vercel'da istalgan bepul Postgres (masalan Neon). Lokalda PGlite, o'rnatish shart emas. |

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| API | NestJS 12, zod | Hujjat talabi, bitta Vercel funksiyasi |
| Web | React 19, Vite | Statik fayl, tez ochiladi, sovuq start faqat API'da |
| Database | PostgreSQL, Drizzle | Tranzaksiya va cheklovlar ball hisobini himoya qiladi |
| Auth | Google OAuth (code flow, PKCE), bazadagi sessiya | Hujjat talabi, sessiyani bekor qilish mumkin |
| Map | Leaflet, OpenStreetMap | Kalitsiz va bepul |

## Feature design

**Data model**: `apps/api/src/db/schema.ts`. Hujjatdagi 7 jadval va `sessions`.

**State transitions**: accepted → preparing → on_the_way → delivered. Olib ketishda on_the_way tashlab o'tiladi. Orqaga qaytish va bekor qilish yo'q.

**API surface** (`/api` ostida):

| Endpoint | Method | Auth |
|---|---|---|
| /products | GET | public |
| /auth/session · /auth/google · /auth/google/callback · /auth/logout | GET/POST | public |
| /auth/dev | POST | faqat lokal (`DEV_LOGIN=1`, production emas) |
| /me (PATCH) · /me/orders · /me/points | GET/PATCH | mijoz |
| /orders | POST | public, ball uchun mijoz |
| /bonuses · /bonuses/:network | GET/POST | mijoz |
| /game/stats · /game/start · /game/:id/finish | GET/POST | mijoz |
| /admin/orders · /admin/orders/:id/status | GET/PATCH | admin |
| /admin/customers · /admin/customers/:id/adjust | GET/POST | admin |
| /staff/login · /staff/logout | POST | public |
| /admin/staff · /admin/staff/:id · /admin/staff/:id/password | GET/POST/DELETE | bosh admin |

**Value sourcing**:

| Value | Source |
|---|---|
| Narx, ball | `products` jadvali, `packages/shared` dagi formula |
| Jami, yetkazish haqi | server hisoblaydi; mijoz ko'rgan summa boshqacha bo'lsa 409 |
| Bugungi sana | Asia/Tashkent (UTC+5) |
| O'yin balli | server: sessiya boshlangan vaqt va to'siqlar soni |
| Admin huquqi | `staff` jadvali: login va server yaratgan parol (scrypt), alohida sessiya. Bosh admin (`owner`) boshqa adminlarni qo'shadi va o'chiradi. Qo'shimcha: `ADMIN_EMAILS` dagi Google email ham bosh admin |

**Key invariants**:
- `points_balance` hech qachon manfiy emas, `game_points_total` 25 000 dan oshmaydi (bazada CHECK).
- Balansning har bir o'zgarishi `points_ledger` ga shu tranzaksiyada yoziladi.
- Bitta buyurtma uchun ball bir marta beriladi (unikal indeks).
- Bir xil `idempotencyKey` bilan qayta yuborilgan buyurtma ikkinchi marta yaratilmaydi.

**Security model**: mijoz faqat o'z ma'lumotini ko'radi. Sessiya cookie HttpOnly, SameSite=Lax. Yozuvchi so'rovlar cheklangan (rate limit).

## Build plan

1. [x] Umumiy qoidalar paketi (AC-2 … AC-8, AC-13)
2. [x] Sxema, migratsiya, katalog (AC-1, AC-3)
3. [x] Kirish va sessiya (AC-15)
4. [x] Buyurtma va ball sarflash (AC-4 … AC-11)
5. [x] Admin holatlari, ball va taklif (AC-12, AC-14)
6. [x] O'yin API (AC-13)
7. [x] Sayt sahifalari (AC-1, AC-2, AC-9, AC-11, AC-16, AC-17)
8. [x] API testlari va brauzer testi
9. [x] Vercel sozlamasi

## Consequences

- O'yin brauzerda ishlaydi, shuning uchun aldashni to'liq to'sib bo'lmaydi. Server juda tez natijani rad etadi va jami foyda 25 000 ball bilan cheklangan.
- Rate limit har bir server nusxasining xotirasida turadi, Vercel'da u taxminiy.
- Mahsulotlarni barcha adminlar panelda qo'shadi va tahrirlaydi. O'chirish yo'q, faqat sotuvdan olinadi, chunki eski buyurtmalar mahsulotga bog'langan. `db:migrate` faqat yetishmayotgan boshlang'ich mahsulotlarni qo'shadi, tahrirlarni bosib ketmaydi.
- Yuklangan rasmlar bazada saqlanadi (`product_images`), brauzer ularni oldindan kichraytiradi. Rasmlar yuzlab bo'lsa, alohida fayl omboriga ko'chirish kerak bo'ladi.
- Instagram va Telegram obunasi uchun bir martadan 1 000 ball (`social_bonuses`). Obuna tekshirilmaydi, mijozning so'ziga ishoniladi: Instagram obunachilarni boshqa saytlarga bildirmaydi. Telegram'ni keyin bot orqali tekshirish mumkin.
