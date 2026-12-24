import { loadEnv } from '../config.js';
import { connect } from './database.js';

loadEnv();
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. The local PGlite database migrates by itself when the API starts.');
  process.exit(1);
}
const connection = await connect(url);
await connection.migrate();
await connection.close();
console.log('Database schema and catalogue are up to date.');
