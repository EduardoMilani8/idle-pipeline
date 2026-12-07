// End-to-end tests: the real game in a real browser (Chromium), against the
// production build served by `vite preview`. Run with `npm run e2e`.
import { defineConfig, devices } from '@playwright/test';

/** Set E2E_BASE_URL to test an already running server (another build, the live site…). */
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: external ?? 'http://localhost:4173/idle-pipeline/',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --port 4173 --strictPort',
        url: 'http://localhost:4173/idle-pipeline/',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
