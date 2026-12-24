import { defineConfig } from '@playwright/test';

/** Runs against its own ports and an in-memory database, so it never touches your local data. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5174', channel: 'chrome', actionTimeout: 8_000, viewport: { width: 390, height: 844 }, locale: 'uz-UZ', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npm start -w @sofia/api',
      timeout: 30_000,
      url: 'http://localhost:3101/api/products',
      env: { PORT: '3101', PGLITE_DIR: 'memory', DEV_LOGIN: '1', ADMIN_EMAILS: 'boss@example.com', DATABASE_URL: '' },
    },
    { command: 'npm run dev -w @sofia/web', url: 'http://localhost:5174', env: { WEB_PORT: '5174', API_URL: 'http://localhost:3101' } },
  ],
});
