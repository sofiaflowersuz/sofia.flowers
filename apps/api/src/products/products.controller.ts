import { Controller, Get, Header, HttpStatus, Inject, Param, ParseUUIDPipe, Res } from '@nestjs/common';
import type { Product } from '@sofia/shared';
import { asc, eq } from 'drizzle-orm';
import type { Response } from 'express';
import { fail } from '../common/http.js';
import type { Db } from '../db/database.js';
import { productImages, products } from '../db/schema.js';
import { DB } from '../db/token.js';
import { toProduct } from './product.mapper.js';

@Controller()
export class ProductsController {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The whole catalogue is a few dozen rows at most, so it is sent in one piece. */
  @Get('products')
  @Header('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=50')
  async list(): Promise<Product[]> {
    const rows = await this.db.select().from(products).where(eq(products.available, true)).orderBy(asc(products.position), asc(products.id));
    return rows.map(toProduct);
  }

  @Get('images/:id')
  async image(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response): Promise<void> {
    const [image] = await this.db.select().from(productImages).where(eq(productImages.id, id));
    if (!image) throw fail(HttpStatus.NOT_FOUND, 'not_found');
    res.set({
      'Content-Type': image.type,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(Buffer.from(image.bytes));
  }
}
