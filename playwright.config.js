import { defineConfig } from '@playwright/test';

const API_PORT = 4100;
const WEB_PORT = 5174;

/**
 * End-to-end run of the real app: Express + a real mongod (e2e/start-stack.js) behind the Vite
 * dev server, driven in the locally installed Google Chrome (no browser download needed).
 */
export default defineConfig({
  testDir: './e2e',
  // The specs share one seeded database, so run them in order in one worker.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node e2e/start-stack.js',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      env: { E2E_API_PORT: String(API_PORT), E2E_CLIENT_ORIGIN: `http://localhost:${WEB_PORT}` },
      timeout: 120_000,
      reuseExistingServer: false,
      stdout: 'pipe',
    },
    {
      command: `npm run dev -w client -- --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { OPSDESK_API_TARGET: `http://localhost:${API_PORT}` },
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
