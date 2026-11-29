import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const apiRoot = fileURLToPath(new URL('../api/', import.meta.url));
const webRoot = fileURLToPath(new URL('./', import.meta.url));

// Dedicated ports: end-to-end runs never attach to `pnpm dev` servers (3000/3001),
// which point at the development database.
const apiPort = 3101;
const webPort = 3100;
const apiUrl = `http://localhost:${apiPort}`;
const webUrl = `http://localhost:${webPort}`;

const testDatabaseUrl = process.env['PG_TEST_DATABASE_URL'];

if (!testDatabaseUrl) {
  throw new Error(
    'PG_TEST_DATABASE_URL is required for end-to-end tests. Start the test database with `docker compose --profile test up -d postgres_test` and export PG_TEST_DATABASE_URL (see apps/api/.env.example).',
  );
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_500 },
  forbidOnly: Boolean(process.env['CI']),
  reporter: process.env['CI'] ? [['line'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: webUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      name: 'API',
      command: 'node src/test/start-e2e-server.ts',
      cwd: apiRoot,
      url: `${apiUrl}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 1_000 },
      stdout: 'pipe',
      env: {
        ...process.env,
        PG_TEST_DATABASE_URL: testDatabaseUrl,
        PORT: String(apiPort),
        API_URL: apiUrl,
        WEB_APP_URL: webUrl,
      },
    },
    {
      name: 'Web',
      command: `node node_modules/vite/bin/vite.js --host localhost --port ${webPort} --strictPort --bypass-lock`,
      cwd: webRoot,
      url: webUrl,
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 1_000 },
      stdout: 'pipe',
      env: {
        ...process.env,
        VITE_API_URL: apiUrl,
        VITE_GOOGLE_TAG_ID: '',
        VITE_GOOGLE_TAG_CONVERSION_DESTINATION: '',
      },
    },
  ],
  outputDir: 'test-results',
});
