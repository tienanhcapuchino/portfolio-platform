// @vitest-environment node
import { readFileSync } from 'node:fs';

const read = (name: string) =>
  readFileSync(new URL(`../../../../../deploy/admin/${name}`, import.meta.url), 'utf8');

const nginx = read('nginx.conf').replace(/\r\n/g, '\n');

describe('nginx configuration', () => {
  it.each([
    [
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
    ],
    ['Strict-Transport-Security', 'max-age=31536000'],
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'no-referrer'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'],
    ['X-Frame-Options', 'DENY'],
  ])('sends %s on every response', (name, value) => {
    expect(nginx).toContain(`add_header ${name} "${value}" always;`);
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
});
