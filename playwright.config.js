import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseURL = process.env.NIKK_E2E_BASE_URL || 'http://127.0.0.1:3000';
const previewUrl = new URL(baseURL);
if (!['127.0.0.1', 'localhost'].includes(previewUrl.hostname)) {
  throw new Error('NIKK_E2E_BASE_URL must be a loopback-only preview.');
}

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  outputDir: join(tmpdir(), 'nikk-terminal-playwright'),
  use: {
    baseURL,
    headless: true,
    serviceWorkers: 'block',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: process.env.NIKK_E2E_BASE_URL ? undefined : {
    command: 'node --import tsx scripts/generate-data.ts && node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 3000 --strictPort',
    url: baseURL,
    reuseExistingServer: true,
  },
});
