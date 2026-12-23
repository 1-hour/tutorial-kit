import { defineConfig } from '@playwright/test';

const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalBaseURL ?? 'http://127.0.0.1:8000';

export default defineConfig({
  testDir: './tests/mobile',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  outputDir: './test-results/mobile',
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    launchOptions: {
      executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    },
    screenshot: 'only-on-failure',
  },
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'python3 -m http.server 8000 --bind 127.0.0.1 --directory out',
        url: baseURL,
        reuseExistingServer: true,
      },
});
