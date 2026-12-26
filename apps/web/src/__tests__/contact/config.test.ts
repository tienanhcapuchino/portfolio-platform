// @vitest-environment node
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { contactMisconfigured, features, turnstileSiteKey } from '@/lib/config';
import { contentSecurityPolicy } from '@/lib/security-headers';
import { renderSitemap, sitemapEntries } from '@/lib/sitemap';
import { checkContactSettings } from '@/lib/startup';
import { resetLogger } from '@/lib/logger';
import { proxy } from '@/proxy';

const SITE_KEY = '1x00000000000000000000AA';

const settings = (flag: string, key: string) => {
  vi.stubEnv('FEATURE_CONTACT', flag);
  vi.stubEnv('TURNSTILE_SITE_KEY', key);
};

beforeEach(() => {
  resetLogger();
  settings('false', '');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const request = () =>
  new NextRequest('http://localhost:3000/', { headers: { host: 'localhost:3000' } });

/** The policy as it was before the contact page existed (NFR3.1), with the report address of U6 at its end. */
const OFF_POLICY =
  "default-src 'self'; script-src 'self' 'nonce-n' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; " +
  "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /internal/csp-report";

describe('when contact is on (NFR1.3)', () => {
  it.each([
    ['false', '', false],
    ['false', SITE_KEY, false],
    ['true', '', false],
    ['true', SITE_KEY, true],
    ['1', 'a_B-9', true],
  ])('flag %j with key %j gives %s', (flag, key, expected) => {
    settings(flag, key);

    expect(features().contact).toBe(expected);
  });

  it.each(['has space', 'x;script-src', '"quoted"', 'khóa', ' padded '])(
    'refuses the site key %j',
    (key) => {
      settings('true', key);

      expect(turnstileSiteKey()).toBeNull();
      expect(features().contact).toBe(false);
      expect(contactMisconfigured()).toBe(true);
    },
  );

  it('logs one error that names the variables and never the value', () => {
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    settings('true', 'bad key value');

    checkContactSettings();

    expect(write).toHaveBeenCalledTimes(1);
    const line = String(write.mock.calls[0]![0]);
    expect(JSON.parse(line)).toMatchObject({ level: 'error', outcome: 'misconfigured' });
    expect(line).toContain('TURNSTILE_SITE_KEY');
    expect(line).not.toContain('bad key value');
  });

  it.each([
    ['false', ''],
    ['true', SITE_KEY],
  ])('logs nothing with flag %j and key %j', (flag, key) => {
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    settings(flag, key);

    checkContactSettings();

    expect(write).not.toHaveBeenCalled();
  });
});

describe('the policy of the pages (NFR3.1)', () => {
  it('is exactly the former one while contact is off', () => {
    expect(contentSecurityPolicy({ nonce: 'n', development: false })).toBe(OFF_POLICY);
    expect(contentSecurityPolicy({ nonce: 'n', development: false, turnstile: false })).toBe(
      OFF_POLICY,
    );
  });

  it('adds Cloudflare to the scripts and the frames only while it is on', () => {
    expect(contentSecurityPolicy({ nonce: 'n', development: false, turnstile: true })).toBe(
      OFF_POLICY.replace("'nonce-n' ", "'nonce-n' https://challenges.cloudflare.com ").replace(
        'https://cloudflareinsights.com;',
        "https://cloudflareinsights.com; frame-src 'self' https://challenges.cloudflare.com;",
      ),
    );
  });

  it('is chosen by the proxy from the same setting', () => {
    const policyOf = () => proxy(request()).headers.get('Content-Security-Policy')!;
    vi.stubEnv('NODE_ENV', 'production');

    expect(policyOf()).not.toContain('challenges.cloudflare.com');
    settings('true', '');
    expect(policyOf()).not.toContain('challenges.cloudflare.com');
    settings('true', SITE_KEY);
    expect(policyOf()).toContain("frame-src 'self' https://challenges.cloudflare.com");
  });
});

describe('the deployment (NFR1.3)', () => {
  const compose = (name: string) =>
    readFileSync(new URL(`../../../../../deploy/${name}`, import.meta.url), 'utf8').replace(
      /\r\n/g,
      '\n',
    );
  const service = (file: string, name: string) =>
    compose(file)
      .split(`\n  ${name}:\n`)[1]!
      .split(/\n\n {2}[a-z]|\n\n[a-z]/)[0]!;

  it('gives the web the public site key and never the secret one', () => {
    const web = service('docker-compose.yml', 'web');

    expect(web).toContain('TURNSTILE_SITE_KEY: ${TURNSTILE_SITE_KEY:-}');
    expect(web).not.toContain('SECRET_KEY');
  });

  it('measures the contact page in both languages', () => {
    expect(compose('docker-compose.yml')).toContain('http://localhost:3000/contact,');
    expect(compose('docker-compose.yml')).toContain('http://localhost:3000/vi/contact');
  });
});

describe('the sitemap', () => {
  it('has the contact page in both languages only while it is on', () => {
    const map = () => renderSitemap(sitemapEntries([]), 'https://x.example');

    expect(map()).not.toContain('/contact');
    settings('true', SITE_KEY);
    expect(map()).toContain('<loc>https://x.example/contact</loc>');
    expect(map()).toContain('<loc>https://x.example/vi/contact</loc>');
  });
});
