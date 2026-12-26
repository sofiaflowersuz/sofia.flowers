---
name: sofia-flowers-design-system
source: "image:design/full.png, image:design/cart.jpg"
character: "Yorug' gul do'koni: pushti devorga tushgan deraza nuri, to'q barg rangidagi serif sarlavhalar, atirgul rangli tugmalar."
tokens: "apps/web/src/styles/tokens.css"
---

## Build mandate
Har sahifa to'liq mahsulot sahifasi: sarlavha, aniq matn, bo'sh, yuklanish va xato holatlari bilan.

## Character & direction
Fon oq va och pushti (`--blush`). Matn to'q yashil (`--leaf`), asosiy amal atirgul rangida (`--rose`). Sarlavhalar Source Serif 4, matn Onest, qo'lyozma bezak Caveat (faqat bosh sahifada). Sariq rang (`--amber`) faqat ballar uchun.

## Composition patterns
- Bosh sahifa (`/`): katta gulli kirish, gul turlari, keyin gullar. Eng pastda salon rasmi va to'rtta qulaylik.
- Gullar (`/gullar`): bosh sahifaning davomi, pushti fonda, ekran kengligida. Manzil va menyu aylantirishga qarab almashadi. Kompyuterda qatorda 5 ta, telefonda 2 ta karta.
- Ichki sahifa sarlavhasi markazda, tagida yurakchali chiziq.
- Telefonda pastki menyu, 860px dan keng ekranda menyu tepada.
- Savatda bo'limlar raqamlangan, summa pushti kartada o'ngda qotib turadi.

## Component & usage rules
- Mahsulot kartasi: oq karta, 1:1 rasm, yurakcha, nom, qalin narx, ball, butun enli tugma. Namunadagi yulduzcha va sharhlar yo'q, chunki haqiqiy sharhlar yo'q: o'rnida ball turadi.
- Tugmalar dumaloq (`--radius-full`), faqat kartadagi tugma `--radius-s`.
- Tanlangan holat pushti fon va atirgul rangli chegara bilan, filtrda to'q yashil fon bilan ko'rsatiladi.
- Mahsulot rasmlari `apps/web/public/bouquets/`: 840x840 WebP, fonsiz, gul 44px chekka bilan markazda. Kadrdan chiqib ketgan gul uchun kvadrat yaqin plan. Asl suratlar `public/products/` da.
- Ikonkalar lucide, emoji ishlatilmaydi. Alohida qorong'i rejim yo'q.

## Responsive & accessibility direction
360px dan boshlab gorizontal scroll bo'lmaydi. Bosiladigan joylar kamida 44px. Matn kontrasti kamida 4.5:1: pushti fonda `--rose` emas, `--rose-deep` ishlatiladi. Xatolar maydon yonida matn bilan yoziladi.
