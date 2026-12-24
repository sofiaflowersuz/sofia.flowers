import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Config } from './config.js';
import type { Db } from './db/database.js';

export async function createApp(config: Config, db: Db, quiet = false): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.with(config, db), {
    logger: quiet ? false : ['log', 'warn', 'error'],
  });
  app.setGlobalPrefix('api');
  app.disable('x-powered-by');
  // One proxy hop (Vercel, or Vite in development) sits in front, so req.ip is the visitor.
  app.set('trust proxy', 1);
  return app;
}
