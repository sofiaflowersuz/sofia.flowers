import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STAFF_LOGIN } from '@sofia/shared';
import { eq } from 'drizzle-orm';
import { loadEnv } from '../config.js';
import { connect } from '../db/database.js';
import { staff, staffSessions } from '../db/schema.js';
import { hashPassword, newPassword } from './staff.service.js';

/** Creates the owner of the admin panel, or gives an existing one a new password: npm run admin:create -- login "Name" */
loadEnv();
const [login = '', name = login] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!url || !STAFF_LOGIN.test(login)) {
  console.error(url ? 'Usage: npm run admin:create -- login "Name" (login: 3-30 lowercase letters and digits)' : 'DATABASE_URL is not set.');
  process.exit(1);
}
const { db, close } = await connect(url);
const password = newPassword();
const passwordHash = await hashPassword(password);
const [owner] = await db
  .insert(staff)
  .values({ login, name, passwordHash, owner: true })
  .onConflictDoUpdate({ target: staff.login, set: { passwordHash, owner: true } })
  .returning({ id: staff.id });
await db.delete(staffSessions).where(eq(staffSessions.staffId, owner!.id));
await close();

// Written to an ignored file, not to the terminal, so the password does not end up in logs.
const folder = fileURLToPath(new URL('../../../../.data/', import.meta.url));
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}admin-${new URL(url).hostname}.txt`, `Login: ${login}\nParol: ${password}\n`);
console.log(`Owner "${login}" is ready. The password is in .data/admin-${new URL(url).hostname}.txt`);
