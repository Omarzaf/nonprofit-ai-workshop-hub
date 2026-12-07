import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

const baseURL = 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: { baseURL, channel: 'chrome', reducedMotion: 'reduce', launchOptions: { chromiumSandbox: true } },
  expect: { toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.01 } },
  webServer: {
    command: 'python3 -m http.server 4174 --bind 127.0.0.1',
    cwd: resolve(__dirname, '..'),
    url: baseURL + '/index.html',
    reuseExistingServer: false,
    stderr: 'ignore',
  },
});
