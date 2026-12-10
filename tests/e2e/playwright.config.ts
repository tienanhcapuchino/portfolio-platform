import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './specs',
  outputDir: './test-results',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.WEB_URL ?? 'http://web:3000',
    trace: 'retain-on-failure',
  },
  // The admin specs share one account whose second factor the setup spec creates, and the api accepts each
  // code once, so they run as a chain: setup, then the password login (u1), then the second factor (u2).
  projects: [
    {
      name: 'chromium',
      testIgnore: /admin-u[12]-.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-setup',
      testMatch: /admin-u2-setup\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-login',
      testMatch: /admin-u1-password-login\.spec\.ts/,
      dependencies: ['admin-setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-two-factor',
      testMatch: /admin-u2-two-factor\.spec\.ts/,
      dependencies: ['admin-login'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
