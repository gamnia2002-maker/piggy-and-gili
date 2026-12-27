import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4197/piggy-and-gili/'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60000,
  use: { baseURL },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4197 --strictPort --bypass-lock',
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop-1440', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'iphone-390', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'iphone-375', use: { browserName: 'chromium', viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
  ],
})
