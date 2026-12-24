import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export interface Config {
  production: boolean;
  /** Public address of the site, no trailing slash. */
  appUrl: string;
  databaseUrl: string | undefined;
  /** Folder of the local PGlite database; undefined keeps it in memory. */
  dataDir: string | undefined;
  google: { clientId: string; clientSecret: string } | null;
  adminEmails: string[];
  devLogin: boolean;
}

export const CONFIG = Symbol('CONFIG');
const root = new URL('../../../', import.meta.url);

/** Reads the repository's .env file, if there is one. Real environment variables win. */
export function loadEnv(): void {
  const file = fileURLToPath(new URL('.env', root));
  if (existsSync(file)) process.loadEnvFile(file);
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const production = env.NODE_ENV === 'production' || Boolean(env.VERCEL);
  if (production && !env.DATABASE_URL) throw new Error('DATABASE_URL is required in production');
  if (production && !env.APP_URL) throw new Error('APP_URL is required in production');
  return {
    production,
    appUrl: (env.APP_URL || 'http://localhost:5173').replace(/\/+$/, ''),
    databaseUrl: env.DATABASE_URL || undefined,
    dataDir: env.PGLITE_DIR === 'memory' ? undefined : env.PGLITE_DIR || fileURLToPath(new URL('.data/pglite', root)),
    google:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
        : null,
    adminEmails: (env.ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean),
    devLogin: !production && env.DEV_LOGIN === '1',
  };
}
