import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './specs',
  outputDir: './test-results',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  workers: 2,
  retries: 0,
  // json: read by scripts/lib/pw-summary.mjs, which writes test-results/e2e/summary.md for Claude Code.
  reporter: [['list'], ['json', { outputFile: './test-results/results.json' }]],
  use: {
    baseURL: process.env.WEB_URL ?? 'http://portfolio-web:3000',
    trace: 'retain-on-failure',
  },
  // The admin specs share one account whose second factor the setup spec creates, and the api accepts each
  // code once, so they run as a chain: setup, then the password login (u1), then the second factor (u2), then the
  // three lockout specs (u3), which lock the one account and wait for the one minute lockout of the test stack to end.
  projects: [
    {
      name: 'chromium',
      // The admin chain, and the u11 public spec that signs in to save a look (project `web-branding` below).
      testIgnore: /(admin-u\d+|web-u11)-.*\.spec\.ts/,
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
    {
      name: 'admin-lockout-password',
      testMatch: /admin-u3-lockout-password\.spec\.ts/,
      dependencies: ['admin-two-factor'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-lockout-totp',
      testMatch: /admin-u3-lockout-totp\.spec\.ts/,
      dependencies: ['admin-lockout-password'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-lockout-recovery',
      testMatch: /admin-u3-lockout-recovery\.spec\.ts/,
      dependencies: ['admin-lockout-totp'],
      use: { ...devices['Desktop Chrome'] },
    },
    // After the lockout specs: it signs in with the same account, which must not be locked meanwhile.
    {
      name: 'admin-inbox',
      testMatch: /admin-u5-inbox\.spec\.ts/,
      dependencies: ['admin-lockout-recovery'],
      use: { ...devices['Desktop Chrome'] },
    },
    // u5-media: signs in with the same account, so it runs after the inbox spec. It also waits for the public specs
    // ('chromium', with the reference screenshots): it sets a cover on a sample project for a while, and a screenshot
    // taken in that time would differ.
    {
      name: 'admin-media',
      testMatch: /admin-u6-media\.spec\.ts/,
      dependencies: ['admin-inbox', 'chromium'],
      use: { ...devices['Desktop Chrome'] },
    },
    // u6-admin-content: three more admin specs, one after the other (they share the account and a sign in uses one
    // code). They make and delete projects, experiences and skills with names of their own, so they also wait for the
    // public specs, whose screenshots and lists must not see them.
    {
      name: 'admin-content-projects',
      testMatch: /admin-u6-projects\.spec\.ts/,
      dependencies: ['admin-media', 'chromium'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-content-editor',
      testMatch: /admin-u6-editor\.spec\.ts/,
      dependencies: ['admin-content-projects'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-content-profile',
      testMatch: /admin-u6-profile-experience-skill\.spec\.ts/,
      dependencies: ['admin-content-editor'],
      use: { ...devices['Desktop Chrome'] },
    },
    // u11-site-branding: the appearance settings change the theme, logo and texts of every page, so these three wait for
    // the public specs ('chromium', with the reference screenshots) and for every other admin spec, and run one after
    // the other (they share the account and the one record of settings). Each puts the defaults back at its end.
    {
      name: 'admin-branding',
      testMatch: /admin-u11-branding\.spec\.ts/,
      dependencies: ['admin-content-profile', 'chromium'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin-branding-login',
      testMatch: /admin-u11-login-brand\.spec\.ts/,
      dependencies: ['admin-branding'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'web-branding',
      testMatch: /web-u11-branding\.spec\.ts/,
      dependencies: ['admin-branding-login'],
      use: { ...devices['Desktop Chrome'] },
    },
    // u12-cv-studio: signs in with the same account and changes the public CV for a while, so it runs last; it publishes
    // the default layout again at its end.
    {
      name: 'admin-cv-studio',
      testMatch: /admin-u12-cv-studio\.spec\.ts/,
      dependencies: ['web-branding', 'chromium'],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
