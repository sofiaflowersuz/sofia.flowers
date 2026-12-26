# Sofia Flowers

Gul do'koni: katalog, savat, buyurtma, ball tizimi, o'yin va boshqaruv paneli.

## Lokal ishga tushirish

Node 22 yoki yangiroq kerak. Baza va kalitlar kerak emas.

```
npm install
npm run dev
```

- Sayt: http://localhost:5173
- Kirish: Kabinet sahifasida istalgan email yozing (faqat lokalda ishlaydi).
- Boshqaruv: `admin@example.com` bilan kiring, keyin http://localhost:5173/admin

Lokal ma'lumotlar `.data/pglite` papkasida saqlanadi.

## Mahsulot va narxlar

Boshqaruv panelidagi **Gullar** bo'limida qo'shiladi va o'zgartiriladi. `apps/api/src/db/catalog.ts` faqat yangi, bo'sh bazaning boshlang'ich ro'yxati.

## Vercel'ga joylash

1. Bepul PostgreSQL oching (Supabase, Irlandiya hududi) va Transaction pooler manzilini oling (port 6543). Oxiriga `?sslmode=no-verify` qo'shing. Hudud boshqa bo'lsa, `vercel.json` dagi `regions` ni moslang.
2. Google Cloud Console'da OAuth client (Web application) yarating. Redirect URI: `https://<domen>/api/auth/google/callback`
3. Vercel loyihasida `APP_URL`, `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS` ni kiriting. Izohlar `.env.example` da.
4. Kompyuteringizda `.env` ga o'sha `DATABASE_URL` ni yozib, `npm run db:migrate` ni bir marta ishga tushiring.
5. Loyihani joylang. Sozlamalar `vercel.json` da tayyor.
