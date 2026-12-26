import { randomUUID } from 'node:crypto';
import { Body, Controller, Get, HttpStatus, Inject, Logger, Param, Post, Put, UseGuards } from '@nestjs/common';
import { type AdminProduct, MAX_DESCRIPTION, MAX_PRICE, PRODUCT_CATEGORIES } from '@sofia/shared';
import { asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { AdminGuard, CurrentAdmin } from '../auth/guards.js';
import type { Admin } from '../auth/staff.service.js';
import { fail, ZodPipe } from '../common/http.js';
import type { Db } from '../db/database.js';
import { productImages, products } from '../db/schema.js';
import { DB } from '../db/token.js';
import { toProduct } from './product.mapper.js';

const UPLOADED = /^\/api\/images\/([0-9a-f-]{36})$/;
const name = z.string().trim().min(1).max(120);
const price = z.int().min(1000).max(MAX_PRICE);
const description = z.string().trim().max(MAX_DESCRIPTION);
const productSchema = z
  .object({
    nameUz: name,
    nameRu: name,
    category: z.enum(PRODUCT_CATEGORIES),
    price,
    oldPrice: price.nullable(),
    descriptionUz: description,
    descriptionRu: description,
    pointsPercent: z.int().min(0).max(100),
    image: z.string().regex(/^\/(api\/images\/[0-9a-f-]{36}|bouquets\/[a-z0-9-]+\.webp)$/),
    available: z.boolean(),
    onSale: z.boolean(),
    onHome: z.boolean(),
  })
  .refine((p) => p.oldPrice === null || p.oldPrice > p.price, { path: ['oldPrice'] });
type ProductBody = z.infer<typeof productSchema>;

/** Trusts the bytes, not the header the browser sent. */
function imageType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

const toAdminProduct = (row: typeof products.$inferSelect): AdminProduct => ({ ...toProduct(row), available: row.available, pointsPercent: row.pointsPercent });

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminProductsController {
  private readonly logger = new Logger(AdminProductsController.name);

  constructor(@Inject(DB) private readonly db: Db) {}

  @Get('products')
  async list(): Promise<AdminProduct[]> {
    const rows = await this.db.select().from(products).orderBy(asc(products.position), asc(products.id));
    return rows.map(toAdminProduct);
  }

  /** A new flower goes to the top of the shop. */
  @Post('products')
  async add(@CurrentAdmin() admin: Admin, @Body(new ZodPipe(productSchema)) body: ProductBody): Promise<AdminProduct> {
    const values = await this.values(body);
    const [row] = await this.db
      .insert(products)
      .values({ ...values, id: `gul-${randomUUID()}`, position: sql`(select coalesce(min(${products.position}), 0) - 1 from ${products})` })
      .returning();
    this.logger.log(`Admin ${admin.id} added product ${row!.id}`);
    return toAdminProduct(row!);
  }

  @Put('products/:id')
  async change(
    @CurrentAdmin() admin: Admin,
    @Param('id') id: string,
    @Body(new ZodPipe(productSchema)) body: ProductBody,
  ): Promise<AdminProduct> {
    const [row] = await this.db.update(products).set(await this.values(body)).where(eq(products.id, id)).returning();
    if (!row) throw fail(HttpStatus.NOT_FOUND, 'not_found');
    this.logger.log(`Admin ${admin.id} changed product ${id}: price ${row.price}, available ${row.available}`);
    return toAdminProduct(row);
  }

  @Post('images')
  async upload(@Body() body: unknown): Promise<{ image: string }> {
    const type = Buffer.isBuffer(body) ? imageType(body) : null;
    if (!type) throw fail(HttpStatus.BAD_REQUEST, 'bad_image');
    // Photos that were replaced, or uploaded and never saved, are cleared a day later.
    await this.db.delete(productImages).where(sql`${productImages.createdAt} < now() - interval '1 day' and not exists (
      select 1 from ${products} where ${products.images} ? ('/api/images/' || ${productImages.id}::text))`);
    const [row] = await this.db.insert(productImages).values({ type, bytes: body as Buffer }).returning({ id: productImages.id });
    return { image: `/api/images/${row!.id}` };
  }

  private async values({ image, descriptionUz, descriptionRu, ...body }: ProductBody) {
    const uploaded = UPLOADED.exec(image)?.[1];
    if (uploaded) {
      const [found] = await this.db.select({ id: productImages.id }).from(productImages).where(sql`${productImages.id}::text = ${uploaded}`);
      if (!found) throw fail(HttpStatus.BAD_REQUEST, 'bad_image');
    }
    return { ...body, description: descriptionUz || null, descriptionRu: descriptionRu || null, images: [image] };
  }
}
