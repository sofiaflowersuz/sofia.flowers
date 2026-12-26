import { pointsFor, type Product } from '@sofia/shared';
import type { products } from '../db/schema.js';

export function toProduct(row: typeof products.$inferSelect): Product {
  return {
    id: row.id,
    category: row.category,
    nameUz: row.nameUz,
    nameRu: row.nameRu,
    price: row.price,
    oldPrice: row.oldPrice,
    points: pointsFor(row.price, row.pointsPercent),
    descriptionUz: row.description ?? '',
    descriptionRu: row.descriptionRu ?? '',
    image: row.images[0] ?? '',
    onSale: row.onSale,
    onHome: row.onHome,
  };
}
