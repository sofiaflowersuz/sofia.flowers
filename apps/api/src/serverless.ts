import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connect } from './db/database.js';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let ready: Promise<Handler> | undefined;

async function boot(): Promise<Handler> {
  const config = readConfig();
  const { db } = await connect(config.databaseUrl);
  const app = await createApp(config, db);
  await app.init();
  return app.getHttpAdapter().getInstance() as Handler;
}

/** Vercel entry point. The app is built once per warm instance and reused. */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= boot().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  (await ready)(req, res);
}
