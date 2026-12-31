import { defineConfig } from '@playwright/test';
const port = process.env.HUB_PORT || 4180;
export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  failOnFlakyTests: true,
  workers: 3,
  reporter: [['list']],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve-docs.js', url: `http://127.0.0.1:${port}/`, reuseExistingServer: true },
});
