import { Controller, Get, Header, Inject } from '@nestjs/common';
import { pointsFor, type Product } from '@sofia/shared';
import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db/database.js';
import { products } from '../db/schema.js';
import { DB } from '../db/token.js';

@Controller('products')
export class ProductsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The whole catalogue is a few dozen rows at most, so it is sent in one piece. */
  @Get()
  @Header('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
  async list(): Promise<Product[]> {
    const rows = await this.db.select().from(products).where(eq(products.available, true)).orderBy(asc(products.position));
    return rows.map((row) => ({
      id: row.id,
      category: row.category,
      nameUz: row.nameUz,
      nameRu: row.nameRu,
      price: row.price,
      oldPrice: row.oldPrice,
      points: pointsFor(row.price, row.pointsPercent),
      image: row.images[0] ?? '',
      onSale: row.onSale,
      onHome: row.onHome,
    }));
  }
}
