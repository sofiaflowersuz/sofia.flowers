import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { fileURLToPath } from 'node:url';
import { catalog } from './catalog.js';
import * as schema from './schema.js';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
/** A database or an open transaction: services accept either. */
export type Tx = Pick<Db, 'select' | 'insert' | 'update' | 'delete' | 'execute' | 'query'>;

export interface Connection {
  db: Db;
  migrate(): Promise<void>;
  close(): Promise<void>;
}

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

/**
 * With DATABASE_URL: real PostgreSQL. Without it: PGlite, PostgreSQL compiled to run inside Node,
 * so development and tests need nothing installed. `dataDir` undefined keeps it in memory.
 */
export async function connect(databaseUrl: string | undefined, dataDir?: string): Promise<Connection> {
  if (databaseUrl) {
    const { default: pg } = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 5, idleTimeoutMillis: 10_000 });
    pool.on('error', (error) => console.error('Idle database connection failed', error.message));
    const db = drizzle(pool, { schema });
    return {
      db: db as unknown as Db,
      migrate: async () => {
        const { migrate } = await import('drizzle-orm/node-postgres/migrator');
        await migrate(db, { migrationsFolder });
        await syncCatalog(db as unknown as Db);
      },
      close: () => pool.end(),
    };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  return {
    db: db as unknown as Db,
    migrate: async () => {
      const { migrate } = await import('drizzle-orm/pglite/migrator');
      await migrate(db, { migrationsFolder });
      await syncCatalog(db as unknown as Db);
    },
    close: () => client.close(),
  };
}

async function syncCatalog(db: Db): Promise<void> {
  const { products } = schema;
  await db.insert(products).values(catalog).onConflictDoUpdate({
    target: products.id,
    set: {
      nameUz: sql`excluded.name_uz`,
      nameRu: sql`excluded.name_ru`,
      category: sql`excluded.category`,
      price: sql`excluded.price`,
      oldPrice: sql`excluded.old_price`,
      images: sql`excluded.images`,
      available: sql`excluded.available`,
      onSale: sql`excluded.on_sale`,
      onHome: sql`excluded.on_home`,
      position: sql`excluded.position`,
    },
  });
}
