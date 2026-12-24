import { mkdirSync } from 'node:fs';
import { createApp } from './app.js';
import { loadEnv, readConfig } from './config.js';
import { connect } from './db/database.js';

loadEnv();
const config = readConfig();
if (!config.databaseUrl && config.dataDir) mkdirSync(config.dataDir, { recursive: true });
const connection = await connect(config.databaseUrl, config.dataDir);
// The embedded database is ours alone, so it can migrate on start. A real one uses `npm run db:migrate`.
if (!config.databaseUrl) await connection.migrate();
const app = await createApp(config, connection.db);
await app.listen(Number(process.env.PORT ?? 3001));
