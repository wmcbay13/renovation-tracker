import { defineConfig } from '@playwright/test'

// Set BASE_URL to test the deployed site instead of a local build.
const live = process.env.BASE_URL
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL: live ?? 'http://localhost:4173/', trace: 'retain-on-failure', launchOptions: process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {} },
  webServer: live ? undefined : { command: 'npm run build && npm run preview', url: 'http://localhost:4173/' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 850 } } },
    { name: 'phone', use: { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } },
  ],
})
