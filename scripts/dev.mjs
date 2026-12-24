// Starts the API and the site together. Needs no database, no Google keys and no .env file.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
process.env.DEV_LOGIN ??= '1';
process.env.ADMIN_EMAILS ??= 'admin@example.com';

const children = [['dev:compile', '@sofia/api'], ['dev', '@sofia/api'], ['dev', '@sofia/web']].map(([script, name]) =>
  spawn('npm', ['run', script, '-w', name], { stdio: 'inherit', shell: true, env: process.env }),
);
for (const child of children) {
  child.on('exit', (code) => {
    children.forEach((other) => other.kill());
    process.exitCode = code ?? 0;
  });
}
