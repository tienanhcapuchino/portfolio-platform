// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const read = (name: string) =>
  readFileSync(new URL(`../../../../../deploy/admin/${name}`, import.meta.url), 'utf8');

const readDeploy = (name: string) =>
  readFileSync(new URL(`../../../../../deploy/${name}`, import.meta.url), 'utf8').replace(
    /\r\n/g,
    '\n',
  );

const nginx = read('nginx.conf').replace(/\r\n/g, '\n');

/** The target policy (U4 security design, section 3): only challenges.cloudflare.com is let in, for scripts and frames. */
const CSP =
  "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

/** The policy of nginx ends with a variable that 40-runtime-config.sh fills with `; report-uri <address>` or nothing (U6). */
const NGINX_CSP = `${CSP}$csp_report_uri`;

const policyOf = (text: string) => /add_header Content-Security-Policy "([^"]+)"/.exec(text)?.[1];

describe('nginx configuration', () => {
  it.each([
    ['Content-Security-Policy', NGINX_CSP],
    ['Strict-Transport-Security', 'max-age=31536000'],
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'no-referrer'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'],
    ['X-Frame-Options', 'DENY'],
  ])('sends %s on every response', (name, value) => {
    expect(nginx).toContain(`add_header ${name} "${value}" always;`);
  });

  // U12: the PDF.js worker of the CV preview. mime.types does not know .mjs, and with nosniff a browser refuses a
  // module worker that is not sent as JavaScript.
  it('sends the .mjs files of the build as JavaScript, in production and in the E2E stack', () => {
    for (const file of [nginx, read('nginx.e2e.conf').replace(/\r\n/g, '\n')]) {
      expect(file).toMatch(
        /location ~ \^\/assets\/\.\+\\\.mjs\$ \{\s*types \{ application\/javascript mjs; \}\s*try_files \$uri =404;/,
      );
    }
  });

  it('defines headers at server level only, so no location can drop them', () => {
    const locations = nginx.match(/^\s*location[^{\n]*\{[^}]*\}/gm) ?? [];

    expect(locations.length).toBeGreaterThanOrEqual(4);
    expect(locations.filter((block) => block.includes('add_header'))).toEqual([]);
  });

  it('listens on 8080, answers /healthz and serves the runtime configuration from /tmp', () => {
    expect(nginx).toContain('listen 8080;');
    expect(nginx).toMatch(/location = \/healthz \{[^}]*return 200 "ok";/);
    expect(nginx).toMatch(/location = \/config\.js \{[^}]*alias \/tmp\/config\.js;/);
  });
});

describe('content security policy (u4-admin-shell)', () => {
  it('is the same string in the production and the E2E nginx files', () => {
    expect(policyOf(nginx)).toBe(NGINX_CSP);
    expect(policyOf(read('nginx.e2e.conf'))).toBe(NGINX_CSP);
    expect(nginx).toContain('include /tmp/csp-report.conf;');
    expect(read('nginx.e2e.conf')).toContain('include /tmp/csp-report.conf;');
  });

  it('lets no script run inline or from eval, and has no connect-src', () => {
    expect(CSP).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(CSP).not.toContain('unsafe-eval');
    expect(CSP).not.toContain('connect-src');
    expect(CSP.match(/unsafe-inline/g)).toHaveLength(1); // style-src only
  });

  it('names no host but Cloudflare for scripts and frames', () => {
    expect(CSP.match(/https:\/\/[^\s;]+/g)).toEqual([
      'https://challenges.cloudflare.com',
      'https://challenges.cloudflare.com',
    ]);
  });

  it('loads the theme script from the same origin', () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
    expect(html).toContain('<script src="/theme-init.js"></script>');
    expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
  });
});

describe('Turnstile keys in the images and the Compose files', () => {
  it('has no value for the secret key in a Dockerfile, in the production Compose file or in nginx', () => {
    for (const name of [
      'admin.Dockerfile',
      'api.Dockerfile',
      'migrator.Dockerfile',
      'web.Dockerfile',
    ]) {
      expect(readDeploy(name)).not.toMatch(/TURNSTILE_SECRET_KEY|Turnstile__SecretKey/);
    }
    const compose = readDeploy('docker-compose.yml');
    expect(compose).toMatch(/Turnstile__SecretKey: \$\{TURNSTILE_SECRET_KEY:-\}/);
    expect(compose).not.toMatch(/Turnstile__SecretKey: [^$\s]/);
    expect(nginx).not.toMatch(/TURNSTILE_SECRET_KEY/);
  });

  it('passes the site key to the admin and to the api from the same variable', () => {
    const compose = readDeploy('docker-compose.yml');
    expect(compose).toContain('TURNSTILE_SITE_KEY: ${TURNSTILE_SITE_KEY:-}');
    expect(compose).toContain('Turnstile__SiteKey: ${TURNSTILE_SITE_KEY:-}');
  });

  it('only the E2E overlay holds a literal secret, and it is a key Cloudflare published for tests', () => {
    const overlay = readDeploy('docker-compose.e2e.yml');
    expect(overlay).toMatch(/Turnstile__SecretKey: 1x0000000000000000000000000000000AA/);
    expect(overlay).toMatch(/ASPNETCORE_ENVIRONMENT: E2E/);
  });
});

describe('runtime configuration script', () => {
  const script = read('40-runtime-config.sh');

  it('has LF line endings so the container can run it', () => {
    expect(script).not.toContain('\r');
    expect(script.startsWith('#!/bin/sh\n')).toBe(true);
  });

  it('writes outside the read only web root and refuses unsafe values', () => {
    expect(script).toContain('/tmp/config.js');
    expect(script).not.toContain('/usr/share/nginx/html');
    expect(script).toContain('*[!A-Za-z0-9:/._-]*)');
  });

  it('writes the Turnstile site key after checking it, and an empty key means off', () => {
    expect(script).toContain('turnstile_site_key="${TURNSTILE_SITE_KEY:-}"');
    expect(script).toContain('*[!A-Za-z0-9_-]*)');
    expect(script).toContain('turnstileSiteKey: "${turnstile_site_key}"');
  });

  // The script runs under a POSIX shell; a machine without one (a Windows shell outside Git Bash) skips these.
  const hasShell = spawnSync('sh', ['-c', 'true']).status === 0;
  const slashes = (value: string) => value.replaceAll('\\', '/');

  describe.skipIf(!hasShell)('the address for CSP reports (U6)', () => {
    const path = new URL('../../../../../deploy/admin/40-runtime-config.sh', import.meta.url);

    function run(env: Record<string, string>) {
      const dir = mkdtempSync(join(tmpdir(), 'admin-config-'));
      try {
        execFileSync('sh', [slashes(path.pathname.replace(/^\/([A-Za-z]:)/, '$1'))], {
          env: {
            ...process.env,
            RUNTIME_CONFIG_PATH: slashes(join(dir, 'config.js')),
            CSP_REPORT_CONF_PATH: slashes(join(dir, 'csp-report.conf')),
            ...env,
          },
          stdio: 'pipe',
        });
        return readFileSync(join(dir, 'csp-report.conf'), 'utf8');
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }

    it('writes an empty report-uri when no address is given', () => {
      expect(run({ CSP_REPORT_URL: '' })).toBe('map $uri $csp_report_uri { default ""; }\n');
    });

    it('writes the absolute address of the web application after the policy', () => {
      expect(run({ CSP_REPORT_URL: 'https://example.test/internal/csp-report' })).toBe(
        'map $uri $csp_report_uri { default "; report-uri https://example.test/internal/csp-report"; }\n',
      );
    });

    it.each([
      '/internal/csp-report',
      'ftp://example.test/x',
      'https://example.test/a"b',
      'https://example.test/a b',
    ])('refuses %s', (value) => {
      expect(() => run({ CSP_REPORT_URL: value })).toThrow();
    });
  });
});
