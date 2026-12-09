/** The made up account of the test stack, created by scripts/e2e.ps1 (not a real secret). */
export const adminAccount = {
  email: 'owner@example.test',
  password: 'e2e-only-Password-4417',
} as const;

export const adminUrl = process.env.ADMIN_URL ?? 'http://admin:8080';
