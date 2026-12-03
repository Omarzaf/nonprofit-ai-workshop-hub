import { defineConfig } from '@playwright/test';

// Serves ../dist (build it first: trunk build --release --public-url ./). Uses installed Google Chrome, no browser download.
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', channel: 'chrome', launchOptions: { chromiumSandbox: true }, trace: 'off', reducedMotion: 'reduce' },
  expect: { toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.01 } },
  webServer: [
    { command: 'python3 -m http.server 4173 --bind 127.0.0.1 --directory ../dist', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
    { command: 'python3 -m http.server 4174 --bind 127.0.0.1 --directory ../..', url: 'http://127.0.0.1:4174', reuseExistingServer: true },
  ],
});
