import type { products } from './schema.js';

type NewProduct = typeof products.$inferInsert;

/**
 * The shop's catalogue. Until the admin panel can edit products, change prices and names here
 * and run `npm run db:migrate`: rows are updated by id. To stop selling something set
 * `available: false`, do not delete the line, because old orders still point at it.
 */
const list: Omit<NewProduct, 'images' | 'position'>[] = [
  { id: 'sofia-fuksiya-savat', category: 'basket', price: 990_000, nameUz: '«SOFIA» Fuksiya va Oq Savat', nameRu: 'Корзина «SOFIA» фуксия и белый' },
  { id: 'nozik-pushti-savat', category: 'basket', price: 990_000, nameUz: '«Nozik Pushti» Gul Savati', nameRu: 'Корзина «Нежно-розовая»' },
  { id: 'oq-marvarid-savat', category: 'basket', price: 990_000, nameUz: '«Oq Marvarid» Gul Savati', nameRu: 'Корзина «Белый жемчуг»' },
  { id: 'qishki-yoqut-savat', category: 'basket', price: 990_000, nameUz: '«Qishki Yoqut» Gul Savati', nameRu: 'Корзина «Зимний рубин»' },
  { id: 'yoqut-xrizantema-quti', category: 'box', price: 350_000, nameUz: '«Yoqut & Oq» Pushti Quti', nameRu: 'Розовая коробка «Рубин и белый»' },
  { id: 'liliya-xrizantema-quti', category: 'box', price: 350_000, nameUz: '«Liliya & Iris» Mayin Quti', nameRu: 'Нежная коробка «Лилия и ирис»' },
  { id: 'osmon-pushti-buket', category: 'bouquet', price: 300_000, nameUz: '«Osmon & Pushti» Buket', nameRu: 'Букет «Небесный и розовый»' },
  { id: 'moviy-krem-buket', category: 'bouquet', price: 300_000, nameUz: '«Moviy & Krem» Buket', nameRu: 'Букет «Голубой и кремовый»' },
  { id: 'shabnam-pushti-buket', category: 'bouquet', price: 300_000, nameUz: '«Shabnam Pushti» Buket', nameRu: 'Букет «Розовая роса»' },
  { id: 'fuksiya-yalpiz-buket', category: 'bouquet', price: 300_000, nameUz: '«Fuksiya & Yalpiz» Buket', nameRu: 'Букет «Фуксия и мята»' },
  { id: 'sapfir-krem-buket', category: 'bouquet', price: 300_000, nameUz: '«Sapfir & Krem» Buket', nameRu: 'Букет «Сапфир и крем»' },
  { id: 'fuksiya-atirgul-dasta', category: 'roses', price: 750_000, nameUz: '«Fuksiya» Atirgullar Dastasi', nameRu: 'Охапка роз «Фуксия»' },
  { id: 'jumiliya-atirgul-dasta', category: 'roses', price: 750_000, nameUz: '«Jumiliya» Oq-Pushti Atirgullar', nameRu: 'Бело-розовые розы «Джумилия»' },
  { id: 'gigant-gortenziya-atirgul', category: 'bouquet', price: 1_250_000, oldPrice: 2_500_000, onSale: true, onHome: false, nameUz: '«Gortenziya & Atirgul» Gigant Buket', nameRu: 'Гигантский букет «Гортензия и роза»' },
];

export const catalog: NewProduct[] = list.map((item, position) => ({
  oldPrice: null,
  onSale: false,
  onHome: true,
  available: true,
  ...item,
  images: [`/products/${item.id}.webp`],
  position,
}));
