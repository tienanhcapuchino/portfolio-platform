// @vitest-environment node
import { NextRequest } from 'next/server';

const log = vi.hoisted(() => vi.fn());
vi.mock('@/lib/logger', () => ({ logger: () => ({ log }) }));

import { POST } from '@/app/internal/csp-report/route';
import {
  isReportContentType,
  MAX_REPORT_BYTES,
  MAX_REPORTS_PER_BODY,
  originOf,
  parseViolations,
  pathOf,
  ReportCounter,
  sourceOf,
} from '@/lib/csp-report';
import { contentSecurityPolicy } from '@/lib/security-headers';
import { proxy } from '@/proxy';

const legacy = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    'csp-report': {
      'document-uri': 'https://site.test/projects/alpha?utm=1#top',
      'effective-directive': 'img-src',
      'violated-directive': 'img-src',
      'blocked-uri': 'https://evil.test/pixel.png?id=7',
      'script-sample': 'SECRET SAMPLE',
      ...over,
    },
  });

const modern = (count = 1) =>
  JSON.stringify(
    Array.from({ length: count }, (_, index) => ({
      type: 'csp-violation',
      url: 'https://site.test/',
      body: {
        documentURL: `https://site.test/page-${index}?q=1`,
        effectiveDirective: 'script-src-elem',
        blockedURL: 'inline',
        sample: 'SECRET SAMPLE',
      },
    })),
  );

let counter = 0;
/** Each test is another source, so the limit of one test does not reach the next. */
const send = (
  body: string,
  type = 'application/csp-report',
  headers: Record<string, string> = {},
) =>
  POST(
    new Request('http://web:3000/internal/csp-report', {
      method: 'POST',
      headers: {
        'content-type': type,
        'cf-connecting-ip': `203.0.113.${(counter += 1)}`,
        ...headers,
      },
      body,
    }),
  );

beforeEach(() => log.mockClear());

describe('the CSP report route (U6)', () => {
  it('answers 204 to a report of the old kind and logs the directive, the blocked origin and the path only', async () => {
    const response = await send(legacy());

    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('info', 'csp violation', {
      route: '/internal/csp-report',
      status: 204,
      directive: 'img-src',
      blocked: 'https://evil.test',
      page: '/projects/alpha',
    });
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/SECRET|utm|pixel|#top/);
  });

  it('takes application/reports+json too, and a charset on the media type', async () => {
    const response = await send(modern(2), 'application/reports+json; charset=utf-8');

    expect(response.status).toBe(204);
    expect(log).toHaveBeenCalledTimes(2);
    expect(log.mock.calls[0]![2]).toMatchObject({
      directive: 'script-src-elem',
      blocked: 'inline',
      page: '/page-0',
    });
  });

  it('logs at most ten reports of one body', async () => {
    await send(modern(25), 'application/reports+json');

    expect(log).toHaveBeenCalledTimes(MAX_REPORTS_PER_BODY);
  });

  it('answers 204 and logs nothing for a body that is not a report', async () => {
    expect((await send('not json')).status).toBe(204);
    expect((await send('{"a":1}')).status).toBe(204);
    expect((await send('[{"type":"deprecation"}]', 'application/reports+json')).status).toBe(204);
    expect(log).not.toHaveBeenCalled();
  });

  it('refuses another media type with 415 and a body over 8 KiB with 413', async () => {
    expect((await send(legacy(), 'application/json')).status).toBe(415);
    expect((await send(legacy(), 'text/plain')).status).toBe(415);
    expect((await send(legacy({ 'script-sample': 'x'.repeat(MAX_REPORT_BYTES) }))).status).toBe(
      413,
    );
    expect(log).not.toHaveBeenCalled();
  });

  it('refuses a body that says it is small and is not, without reading all of it', async () => {
    const big = 'x'.repeat(MAX_REPORT_BYTES * 4);
    const response = await send(big, 'application/csp-report', { 'content-length': '10' });

    expect(response.status).toBe(413);
  });

  it('takes 30 reports a minute from one source and drops the rest without a log line', async () => {
    const source = { 'cf-connecting-ip': '198.51.100.9' };
    for (let index = 0; index < 30; index += 1) {
      expect((await send(legacy(), 'application/csp-report', source)).status).toBe(204);
    }
    expect(log).toHaveBeenCalledTimes(30);

    expect((await send(legacy(), 'application/csp-report', source)).status).toBe(204);
    expect(log).toHaveBeenCalledTimes(30);

    // Another source is not held back.
    expect(
      (await send(legacy(), 'application/csp-report', { 'cf-connecting-ip': '198.51.100.10' }))
        .status,
    ).toBe(204);
    expect(log).toHaveBeenCalledTimes(31);
  });
});

describe('what is kept of a report', () => {
  it('reduces an address to its origin and a page to its path', () => {
    expect(originOf('https://x.test/a/b?c=1#d')).toBe('https://x.test');
    expect(originOf('inline')).toBe('inline');
    expect(originOf('eval')).toBe('eval');
    expect(originOf('data:image/png;base64,AAAA')).toBe('data:');
    expect(originOf('')).toBe('');
    expect(originOf('some text with spaces')).toBe('');
    expect(pathOf('https://x.test/a/b?c=1#d')).toBe('/a/b');
    expect(pathOf('not an address')).toBe('');
  });

  it('keeps no report without a directive', () => {
    expect(
      parseViolations(legacy({ 'effective-directive': '', 'violated-directive': '' })),
    ).toEqual([]);
  });

  it('knows the two media types', () => {
    expect(isReportContentType('application/csp-report')).toBe(true);
    expect(isReportContentType('Application/Reports+JSON; charset=utf-8')).toBe(true);
    expect(isReportContentType('application/json')).toBe(false);
    expect(isReportContentType(null)).toBe(false);
  });

  it('names the source by the address Cloudflare saw, else the first forwarded one', () => {
    expect(
      sourceOf(new Headers({ 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '2.2.2.2' })),
    ).toBe('1.1.1.1');
    // x-forwarded-for is set by the caller, so it never picks the bucket: rotating it cannot get around the limit.
    expect(sourceOf(new Headers({ 'x-forwarded-for': '2.2.2.2, 3.3.3.3' }))).toBe('unknown');
    expect(sourceOf(new Headers({ 'x-forwarded-for': '4.4.4.4' }))).toBe('unknown');
    expect(sourceOf(new Headers())).toBe('unknown');
  });
});

describe('the counter of reports', () => {
  it('lets a source send its limit in a window, then starts again after the window', () => {
    const counter = new ReportCounter(3, 1000);

    expect([1, 2, 3, 4].map(() => counter.take('a', 0))).toEqual([true, true, true, false]);
    expect(counter.take('a', 999)).toBe(false);
    expect(counter.take('a', 1000)).toBe(true);
    expect(counter.take('b', 10)).toBe(true);
  });

  it('keeps its memory bounded when many sources come at once', () => {
    const counter = new ReportCounter(1, 60_000);

    for (let index = 0; index < 5000; index += 1) {
      counter.take(`source-${index}`, 0);
    }

    expect(counter.size).toBeLessThanOrEqual(2000);
  });
});

describe('the proxy and the report route', () => {
  const request = (path: string, headers: Record<string, string>) =>
    new NextRequest(`http://localhost:3000${path}`, {
      headers: { host: 'localhost:3000', ...headers },
    });

  it('lets the report route through the tunnel, with the headers, and keeps the wall around the rest of /internal', () => {
    const tunnel = { 'cf-connecting-ip': '1.1.1.1', 'cf-ray': 'abc', host: 'tienanh2709.id.vn' };

    const report = proxy(request('/internal/csp-report', tunnel));
    const revalidate = proxy(request('/internal/revalidate', tunnel));

    expect(report.status).toBe(200);
    expect(report.headers.get('Content-Security-Policy')).toContain(
      'report-uri /internal/csp-report',
    );
    expect(report.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(revalidate.status).toBe(404);
    expect(proxy(request('/internal/csp-report/x', tunnel)).status).toBe(404);
    expect(proxy(request('/internal', tunnel)).status).toBe(404);
  });

  it('ends the policy of every page with the report address', () => {
    const policy = contentSecurityPolicy({ nonce: 'n', development: false });

    expect(policy.endsWith("frame-ancestors 'none'; report-uri /internal/csp-report")).toBe(true);
    expect(policy).toContain("default-src 'self'");
  });
});
