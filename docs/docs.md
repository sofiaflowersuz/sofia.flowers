# Sofia Flowers: veb-do'kon spetsifikatsiyasi

**Holat:** qoralama v3 (egasining barcha javoblari kiritilgan)
**Asos:** https://gullar-landing.vercel.app/ saytining ekran tasvirlari va egasining javoblari. Admin panel ekrani Yumn loyihasidan olingan, faqat namuna.
**Texnik stek:** NestJS (backend), Vercel'da bepul server.

## 1. Maqsad

Sofia Flowers: Toshkentdagi gul do'koni. Mijoz saytdan gul yoki buket tanlaydi, savatga qo'shadi, yetkazib berish yoki olib ketishni tanlaydi va buyurtmani rasmiylashtiradi. Har bir xariddan ball yig'iladi. Ballar keyingi xaridlarda to'liq yoki qisman to'lov sifatida ishlatiladi. Ball olishning yana bir yo'li "Bepul" bo'limidagi o'yin.

Maqsadli foydalanuvchilar: asosan telefon orqali kiruvchi mijozlar (Instagram yoki do'st ulashgan havola orqali).

## 2. Sahifalar va navigatsiya

Pastki menyu (mobil): **Gullar**, **Aksiya**, **Bonuslar** (avval "Bepul" edi), **Savat**, **Kabinet**. (**Premium** olib tashlandi.)

Yuqori panel: logotip, til almashtirish (hozir **RU**), savat tugmasi (mahsulot soni bilan).

| Sahifa | Maqsad |
|---|---|
| Gullar (bosh sahifa) | "Bugungi gullar" katalogi, bosh sahifaning davomi |
| Aksiya | Chegirmaga tushgan gullar ro'yxati |
| Bonuslar | Uchta bonus: gullar parvozi o'yini (7.3), Instagram va Telegram obunasi (har biri bir marta +1000 ball) |
| Savat | Tanlangan mahsulotlar, yetkazib berish, buyurtmachi ma'lumoti, to'lov |
| Kabinet | Google orqali kirish, ballar, buyurtmalar, taklif havolasi |

## 3. Katalog

- Bosh sahifada **13 ta** mahsulot (hozirgi holat).
- Har bir mahsulot kartasida: rasm, nom, narx (so'm), ball qiymati.
- Narx filtri olib tashlangan. Gullar kompyuterda bir qatorda 5 ta, telefonda 2 ta.
- Mahsulot narxlari hozircha 300 000 dan 990 000 so'mgacha.
- **Alohida tafsilot sahifasi yo'q.** Mahsulot haqidagi qo'shimcha ma'lumot (tavsif, tarkibi) keyinroq egasi tomonidan beriladi. Hozircha karta bo'sh qoladi.
- Mahsulotlarni qo'shish, tahrirlash va narx o'zgartirish hozircha dasturchi tomonidan qilinadi. Admin panel keyinroq qo'shiladi (11-bo'lim).

### 3.1. Ball ko'rsatkichi
- Har bir kartada "+N ball" belgisi.
- Qoida: **1 ball = 1 so'm**, ball = narxning **10 foizi** (masalan 990 000 so'm → 99 000 ball).

## 4. Aksiya

- Chegirmaga tushgan gullar alohida bo'limda ham, umumiy gullar ro'yxatida ham ko'rsatiladi.
- Aksiyadagi mahsulotning yangi narxi va eski narxi ko'rsatiladi (aniq ko'rinish keyin tasdiqlanadi).

## 5. Savat

- Mahsulot: rasm, nom, narx, ball, miqdor tanlagich (− / +), o'chirish tugmasi.
- Xulosa: **Gullar narxi**, **Yetkazib berish**, **Jami to'lov**.
- Ballar balansi savat sahifasida ko'rinadi.

## 6. Buyurtma rasmiylashtirish (checkout)

### 6.1. Qanday olasiz?
- **Yetkazib berish** yoki **Do'kondan olib ketish**.

### 6.2. Yetkazib berish
- Faqat **Toshkent shahri** bo'ylab.
- Ish vaqti: **10:00 – 00:00**. Mijoz **istalgan vaqt oralig'ini** tanlaydi.
- Manzil: xaritada joy belgilash yoki qo'lda kiritish.
- Yetkazish usullari:
  - **Oddiy kuryer**: 50–70 daqiqa, **25 000 so'm**. **600 000 so'mdan yuqori** buyurtmada **bepul**.
  - **Tezkor ekspress**: 30–40 daqiqa, **doim 45 000 so'm**.
- Tuman (dropdown, masalan "Mirzo Ulug'bek tumani").
- Ko'cha, uy va xonadon (majburiy).
- Bepul tabriknoma matni (ixtiyoriy).

### 6.3. Buyurtmachi ma'lumotlari
- **Ismingiz**: ixtiyoriy.
- **Telefon raqamingiz**: majburiy, +998 formati.
- **Boshqa kishiga sovg'a** (checkbox). Belgilanganda:
  - **Qabul qiluvchi ismi**: ixtiyoriy.
  - **Qabul qiluvchi telefoni**: majburiy, +998 formati.
  - "Syurpriz yetkazib berish" rejimi.

### 6.4. To'lov turi
- **Naqd pul**: olib ketishda yoki kuryerga yetkazilganda.
- **Click / Payme**: hozircha **vaqtincha mavjud emas**. Merchant ulanmagan. Tugma yashirilgan yoki o'chirilgan holatda bo'ladi, keyinroq ulanadi.
- **Ballar bilan to'lov**: jami summa (yetkazib berish narxi ham) ballar bilan to'liq yopilsa, buyurtma to'lovsiz rasmiylashtiriladi.

### 6.5. Tasdiqlash
- Tugma: **"Buyurtmani tasdiqlash · {jami} so'm"**.
- Buyurtma admin panelga tushadi. Bildirishnoma yo'q, buyurtma telefon orqali tasdiqlanadi.
- **Buyurtmani bekor qilish mumkin emas.** Mijoz bekor qilish tugmasini ko'rmaydi.

## 7. Ball tizimi

### 7.1. Ball yig'ish
- **1 ball = 1 so'm.**
- Ballar **buyurtma yetkazilgandan keyin** hisobga qo'shiladi.
- Hisoblash: **gullar narxining 10 foizi** (yetkazib berish narxi hisobga kirmaydi).

### 7.2. Ball sarflash
- Ballar bilan buyurtma summasini (yetkazib berish narxi ham) to'liq yopish mumkin.
- Minimal ball chegarasi yo'q.
- 1 ball = 1 so'm chegirma.

### 7.3. Bonuslar sahifasidagi o'yin (gullar parvozi)
- Mijoz qush bilan o'yinni o'ynaydi: ekranni yoki probelni bosib qushni uchiradi, gul bezakli to'siqlar orasidan o'tadi.
- Har 5 ta to'siqdan keyin tezlik oshadi. Bosqichlar ko'rsatiladi (1-bosqich va hokazo). O'yin natijasi (to'siqlar soni va rekord) ekranda ko'rinadi.
- Yakunida **"Yakunlash va saqlash"** tugmasi bilan natija saqlanadi.
- Ball qoidasi: **4 ta to'siqdan o'tilsa +1000 ball**, aks holda **0**.
- **Limit**: kunlik limit yo'q. Bitta akkaunt o'yin orqali jami **25 000 ball** oladi. Shu chegaradan keyin bu akkaunt o'yindan ball olmaydi.

### 7.4. Do'stni taklif qilish
- Taklif qilgan mijoz **+5000 ball** oladi.
- Shart: taklif qilingan do'st **ro'yxatdan o'tgan** va **birinchi buyurtmasini** qilgan bo'lishi kerak.
- Kabinetda shaxsiy taklif havolasi bor. Bir do'st bir marta hisoblanadi.

## 8. Kabinet

- Kirish: **Google** orqali. Ro'yxatdan o'tish telefon raqami kiritilgandan keyin tugaydi, raqamsiz kabinet, o'yin balli va bonuslar yopiq.
- Ko'rsatiladi: ballar balansi, buyurtmalar tarixi, shaxsiy ma'lumotlar, taklif havolasi.

## 9. Til

- O'zbek (asosiy) va rus (**RU** tugmasi). Barcha matnlar tarjima qilinadi.

## 10. Ma'lumotlar modeli (taxminiy)

| Jadval | Maydonlar |
|---|---|
| products | id, nom, brend, tavsif (keyinroq), narx, eski_narx (aksiya), ball_foizi (10), rasmlar, mavjud, aksiyada, kategoriya, bosh_sahifada |
| orders | id, raqam, mijoz_id, holat, jami, yetkazib_berish_turi, yetkazib_berish_narxi, manzil, tuman, vaqt_oraligi, to'lov_turi, ballar_bilan_to'langan, sovg'a, qabul_qiluvchi, tabriknoma, yaratilgan_vaqt |
| order_items | order_id, product_id, miqdor, narx, ball |
| customers | id, google_id, ism, telefon, ballar_balansi, o'yin_ballari_jami |
| points_ledger | id, mijoz_id, miqdor (+/-), sabab (buyurtma, o'yin, taklif, sarflash), order_id, yaratilgan_vaqt |
| referrals | taklif_qiluvchi_id, taklif_qilingan_id, holat, sana |
| game_results | id, mijoz_id, to'siqlar_o'tdi, ball, sana |

## 11. Admin panel

Yuborilgan ekran Yumn loyihasiniki, Sofia Flowers uchun namuna. Sofia uchun kerak:
- **Buyurtmalar**: holat (qabul qilindi, tayyorlanmoqda, yo'lda, yetkazildi), mijoz, manzil, to'lov turi, sovg'a.
- **Mahsulotlar**: qo'shish, tahrirlash, narx, mavjud, aksiya, bosh sahifada. Hozircha dasturchi qiladi, admin panel keyinroq.
- **Mijozlar** va ball balansi, qo'lda tuzatish.
- Kirish: admin uchun alohida rol.

## 12. Bildirishnomalar

Yo'q. Buyurtma telefon orqali tasdiqlanadi. Keyinchalik qo'shish mumkin.

## 13. Texnik eslatma

- Backend: **NestJS**, Vercel'da bepul.
- Vercel'da doimiy ma'lumotlar bazasi yo'q. Alohida baza kerak (masalan PostgreSQL). Tanlov keyinroq tasdiqlanadi.
- Bepul rejaning cheklovlari (so'rov limiti, sovuq start) tekshirilishi kerak.
- Google OAuth sozlanadi.
- Click/Payme keyinchalik ulanadi.
- O'yin frontendda ishlaydi, natija backendga yuboriladi. Ball hisobi faqat serverda hisoblanadi (mijoz yuborgan ballni ishonchsiz deb qabul qilmaslik kerak).

## 14. Qabul mezonlari

- **AC-1**: Bosh sahifada mahsulotlar va ball belgisi ko'rinadi.
- **AC-2**: (bekor qilingan) Narx filtri olib tashlandi.
- **AC-3**: Ball = narxning 10 foizi.
- **AC-4**: Savat jami = gullar narxi + yetkazib berish (bepul bo'lsa 0).
- **AC-5**: 600 000 so'mdan yuqori buyurtmada oddiy kuryer bepul. Ekspress doim 45 000.
- **AC-6**: Yetkazib berish faqat Toshkent shahri.
- **AC-7**: Telefon majburiy. Qabul qiluvchi telefoni sovg'a belgilanganda majburiy. Manzil yetkazib berishda majburiy.
- **AC-8**: Telefon +998 formatida tekshiriladi.
- **AC-9**: Naqd to'lov ishlaydi. Click/Payme tugmasi ko'rinmaydi yoki o'chiq.
- **AC-10**: Ballar bilan to'liq to'lovda (yetkazib berish ham) buyurtma to'lovsiz yakunlanadi.
- **AC-11**: Buyurtma bekor qilinmaydi (bekor qilish tugmasi yo'q).
- **AC-12**: Buyurtma yetkazilgandan keyin ballar qo'shiladi.
- **AC-13**: O'yin: 4 ta to'siqdan o'tilsa +1000 ball, aks holda 0. Akkaunt uchun o'yin orqali jami 25 000 ball chegarasi.
- **AC-14**: Do'stni taklif qilish: do'st ro'yxatdan o'tib birinchi buyurtmasini qilganda +5000 ball, bir do'st bir marta.
- **AC-15**: Kabinetga Google orqali kirish.
- **AC-16**: Savat va buyurtma ma'lumotlari brauzer yangilanganda yo'qolmaydi.
- **AC-17**: Telefonda gorizontal scroll bo'lmaydi (360px).

## 15. Ochiq fikrlar

- Mahsulot tafsilotlari (tavsif, tarkibi) egasi tomonidan keyin beriladi.
- Aksiyaning eski va yangi narx ko'rinishi aniq emas.
- O'yinning "4 ta to'siq" qoidasi: bu aynan 4 ta to'siqni ketma-ket o'tishmi yoki jami 4 ta to'siqmi, tasdiqlanishi kerak.
- Ekspress yetkazib berishda ballar bilan to'lov ruxsat etiladimi: javob "ha" deb berilgan, lekin aniqlashtirilsin.