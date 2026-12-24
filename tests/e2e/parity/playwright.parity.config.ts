// Config riêng cho bài so prototype. Đặt ở tests/e2e/parity/. Không gộp vào config e2e chính.
import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const proto = path.resolve(__dirname, '../../../docs/public-site-redesign/v2/prototype.html');
process.env.PARITY_PROTO_URL = pathToFileURL(proto).href;

export default defineConfig({
  testDir: __dirname,
  testMatch: 'design-parity.spec.ts',
  snapshotPathTemplate: '{testDir}/__prototype__/{arg}{ext}', // hai project dùng chung một bộ ảnh: ảnh của prototype là chuẩn
  outputDir: path.join(__dirname, '__results__'),
  fullyParallel: true,
  workers: 4,
  timeout: 120_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(__dirname, '__report__'), open: 'never' }],
    // read by scripts/lib/pw-summary.mjs (design-parity.ps1 writes __summary__/summary.md with every diff).
    ['json', { outputFile: path.join(__dirname, '__summary__', 'results.json') }],
  ],
  use: {
    ...devices['Desktop Chrome'],
    deviceScaleFactor: 1,
    locale: 'en-GB',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'prototype' },
    { name: 'local', use: { baseURL: process.env.PARITY_LOCAL_URL || 'http://localhost:3000' } },
  ],
});
