import express from 'express';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import rendermw, {
  RenderCache,
  buildJsonLd,
  buildBreadcrumbSchema,
  buildShell,
  escapeHtml,
  isBot,
} from '../src/index';
import { sanitizeUrl } from '../src/escape';
import type { RenderOptions, RenderPayload } from '../src/types';

const SITE = 'https://example.com';
const BOT = 'Googlebot/2.1';
const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';

const payload = (overrides: Partial<RenderPayload> = {}): RenderPayload => ({
  title: 'Title',
  description: 'Description',
  canonical: 'https://example.com/page',
  html: '<h1>Body</h1>',
  trustedHtml: true,
  ...overrides,
});

const shell = (overrides: Partial<RenderPayload>) => buildShell(payload(overrides), SITE);

/** App with one `/p/:slug` route that echoes the slug, then a plain-text fallback. */
function makeApp(options: Partial<RenderOptions> = {}, before?: express.RequestHandler) {
  const app = express();
  if (before) app.use(before);
  app.use(
    rendermw({
      siteUrl: SITE,
      routes: [{ path: '/p/:slug', render: async ({ slug }) => payload({ title: slug }) }],
      ...options,
    })
  );
  app.use((req, res) => {
    res.send(`fallback ${req.method}`);
  });
  return app;
}

const botGet = (app: express.Express, url: string) => request(app).get(url).set('User-Agent', BOT);

let errorSpy: jest.SpyInstance;
let warnSpy: jest.SpyInstance;
beforeEach(() => {
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('HTML escaping', () => {
  it('escapes every special character, including the backtick', () => {
    expect(escapeHtml(`&<>"'\``)).toBe('&amp;&lt;&gt;&quot;&#39;&#96;');
  });

  it('turns null and undefined into an empty string', () => {
    expect(escapeHtml(null) + escapeHtml(undefined)).toBe('');
  });

  it('blocks a <title> breakout', () => {
    const html = shell({ title: '</title><script>alert(1)</script>' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>');
  });

  const fields = ['title', 'description', 'canonical', 'ogImage', 'ogType', 'lang'] as const;
  const breakouts = [`" autofocus onfocus="alert(1)`, `' onmouseover='alert(1)`];
  test.each(fields.flatMap((field) => breakouts.map((attack) => [field, attack] as const)))(
    'blocks an attribute breakout in %s: %s',
    (field, attack) => {
      const value =
        field === 'canonical' || field === 'ogImage' ? `https://example.com/${attack}` : attack;
      const html = shell({ [field]: value });
      expect(html).not.toContain(attack);
      expect(html).toContain(escapeHtml(attack));
    }
  );

  it('escapes the body unless trustedHtml is exactly true', () => {
    const html = '<img src=x onerror=alert(1)>';
    for (const trustedHtml of [undefined, false, 'true' as unknown as boolean]) {
      expect(shell({ html, trustedHtml })).not.toContain('<img');
    }
    expect(shell({ html, trustedHtml: true })).toContain(html);
  });

  it('warns once when markup is escaped because trustedHtml is missing', async () => {
    const app = makeApp({
      routes: [{ path: '/p/:slug', render: async () => payload({ trustedHtml: undefined }) }],
    });
    await botGet(app, '/p/a');
    await botGet(app, '/p/b');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});

describe('JSON-LD escaping', () => {
  const attack = { name: '</script><script>alert(1)</script><!-- & \u2028\u2029' };

  test.each([
    ['object', attack],
    ['array', [attack]],
  ])('blocks a script breakout from an %s', (_kind, schema) => {
    const out = buildJsonLd(schema);
    const body = out.slice(out.indexOf('\n') + 1, out.lastIndexOf('\n'));
    expect(body).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(body)).toEqual(attack);
  });

  it('blocks a script breakout from a breadcrumb name', () => {
    const html = shell({ breadcrumbs: [{ name: attack.name, url: '/a' }] });
    expect(html).not.toContain('<script>alert');
  });
});

describe('URL sanitization', () => {
  const unsafe = [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\nscript:alert(1)',
    'vbscript:msgbox(1)',
    'data:text/html,<script>alert(1)</script>',
    '//attacker.com/x',
    '/\\attacker.com/x',
    'https:///attacker.com',
    'https://example.com/\r\nSet-Cookie: a=b',
    '/path\u0000',
    '',
    null,
    ['https://example.com'],
  ];

  test.each(unsafe.map((url) => [url]))('rejects %j', (url) => {
    expect(sanitizeUrl(url)).toBeNull();
    const html = shell({ canonical: url as string });
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('og:url');
  });

  test.each([
    'https://example.com/a?b=1',
    'http://example.com',
    'HTTPS://EXAMPLE.COM/',
    '/',
    '/path',
  ])('accepts %s', (url) => expect(sanitizeUrl(url)).toBe(url));

  test.each([
    'javascript:alert(1)',
    'data:text/html,x',
    '//attacker.com/x',
    '/\\attacker.com',
    '/a\r\nb',
  ])('omits og:image and twitter:image for %j', (ogImage) => {
    const html = shell({ ogImage });
    expect(html).not.toContain('og:image');
    expect(html).not.toContain('twitter:image');
  });

  it('omits an unsafe breadcrumb URL but keeps its name', () => {
    const schema = JSON.stringify(
      buildBreadcrumbSchema([{ name: 'X', url: 'javascript:alert(1)' }])
    );
    expect(schema).toContain('"name":"X"');
    expect(schema).not.toContain('javascript');
  });
});

describe('Response headers', () => {
  it('sets safe headers on fresh and cached responses', async () => {
    const app = makeApp();
    for (const source of ['fresh', 'cache']) {
      const res = await botGet(app, '/p/a');
      expect(res.headers).toMatchObject({
        'x-render-mw': source,
        'content-type': 'text/html; charset=utf-8',
        'x-content-type-options': 'nosniff',
        'cache-control': 'private',
        vary: 'User-Agent',
      });
    }
  });

  it('keeps Vary and Cache-Control values that are already set', async () => {
    const app = makeApp({}, (_req, res, next) => {
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Cache-Control', 'public, max-age=60');
      next();
    });
    const { headers } = await botGet(app, '/p/a');
    expect(headers.vary).toBe('Accept-Encoding, User-Agent');
    expect(headers['cache-control']).toBe('public, max-age=60');
  });
});

describe('Cache bounds and keys', () => {
  it('stays capped under a flood of unique keys, 1000 by default', () => {
    const cache = new RenderCache();
    for (let i = 0; i < 5000; i++) cache.set(`/k${i}`, 'x', 60);
    expect(cache.size()).toBe(1000);
  });

  it('evicts the least recently used entry', () => {
    const cache = new RenderCache(2);
    cache.set('a', 'a', 60);
    cache.set('b', 'b', 60);
    cache.get('a');
    cache.set('c', 'c', 60);
    expect([cache.get('a'), cache.get('b'), cache.get('c')]).toEqual(['a', null, 'c']);
  });

  it('does not evict another entry when overwriting a key', () => {
    const cache = new RenderCache(2);
    cache.set('a', '1', 60);
    cache.set('b', '1', 60);
    cache.set('b', '2', 60);
    expect([cache.get('a'), cache.get('b')]).toEqual(['1', '2']);
  });

  test.each([NaN, 0, -1])('stores nothing for a TTL of %p', (ttl) => {
    const cache = new RenderCache();
    cache.set('a', 'x', ttl);
    expect(cache.size()).toBe(0);
  });

  test.each([NaN, 0, -1, 1.5, Infinity])('rejects a maxEntries of %p', (maxEntries) => {
    expect(() => rendermw({ siteUrl: SITE, routes: [], maxEntries })).toThrow(RangeError);
  });

  it('applies maxEntries to the middleware cache', async () => {
    const app = makeApp({ maxEntries: 2 });
    for (const q of [1, 2, 3]) await botGet(app, `/p/a?q=${q}`);
    expect((await botGet(app, '/p/a?q=3')).headers['x-render-mw']).toBe('cache');
    expect((await botGet(app, '/p/a?q=1')).headers['x-render-mw']).toBe('fresh');
  });

  it('ignores query order and host headers in the key', async () => {
    const app = makeApp();
    await botGet(app, '/p/a?x=1&y=2');
    const res = await botGet(app, '/p/a?y=2&x=1').set('X-Forwarded-Host', 'attacker.com');
    expect(res.headers['x-render-mw']).toBe('cache');
    expect(res.text).not.toContain('attacker.com');
  });
});

describe('Bot detection', () => {
  it('scans a hostile 100 KB User-Agent in under 1 ms', () => {
    const ua = 'google'.repeat(17_000);
    const times = Array.from({ length: 50 }, () => {
      const start = process.hrtime.bigint();
      isBot(ua, ['custom']);
      return Number(process.hrtime.bigint() - start) / 1e6;
    }).sort((a, b) => a - b);
    expect(times[25]).toBeLessThan(1);
  });

  it('only scans the first 1024 characters', () => {
    expect(isBot('x'.repeat(1015) + 'googlebot')).toBe(true);
    expect(isBot('x'.repeat(1016) + 'googlebot')).toBe(false);
  });

  it('ignores an empty custom pattern instead of matching everyone', () => {
    expect(isBot(CHROME, [''])).toBe(false);
  });

  test.each([undefined, ['Googlebot', 'x']])('passes through a User-Agent of %p', async (ua) => {
    const next = jest.fn() as NextFunction;
    const req = { method: 'GET', path: '/', headers: { 'user-agent': ua } } as unknown as Request;
    await rendermw({ siteUrl: SITE, routes: [] })(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('Runtime resilience', () => {
  it('falls through on malformed percent-encoding', async () => {
    expect((await botGet(makeApp(), '/p/%E0%A4%A')).text).toBe('fallback GET');
  });

  test.each(['POST', 'PUT', 'DELETE'] as const)(
    'does not intercept a bot %s request',
    async (method) => {
      const verb = method.toLowerCase() as 'post' | 'put' | 'delete';
      const res = await request(makeApp())[verb]('/p/a').set('User-Agent', BOT);
      expect(res.text).toBe(`fallback ${method}`);
    }
  );

  it('answers a bot HEAD request with headers only', async () => {
    const res = await request(makeApp()).head('/p/a').set('User-Agent', BOT);
    expect(res.headers['x-render-mw']).toBe('fresh');
    expect(res.text).toBeFalsy();
  });

  it('survives query values that throw when converted to a string', async () => {
    const app = makeApp({
      routes: [
        { path: '/p/:slug', render: async (_params, query) => payload({ title: query.q }) },
        { path: '/ignores-query', render: async () => payload() },
      ],
    });
    expect((await botGet(app, '/p/a?q[toString]=x&r=1')).text).toBe('fallback GET');
    expect((await botGet(app, '/ignores-query?q[toString]=x&r=1')).headers['x-render-mw']).toBe(
      'fresh'
    );
  });

  test.each([
    [
      'throws synchronously',
      () => {
        throw new Error('boom');
      },
    ],
    ['rejects', () => Promise.reject(new Error('boom'))],
  ])('falls through when render() %s', async (_name, render) => {
    const app = makeApp({
      routes: [{ path: '/p/:slug', render: render as () => Promise<RenderPayload> }],
    });
    expect((await botGet(app, '/p/a')).text).toBe('fallback GET');
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('falls through without an error when render() returns null', async () => {
    const app = makeApp({ routes: [{ path: '/p/:slug', render: async () => null }] });
    expect((await botGet(app, '/p/a')).text).toBe('fallback GET');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('passes render() errors to the Express error handler with forwardErrors', async () => {
    const app = makeApp({
      forwardErrors: true,
      routes: [{ path: '/p/:slug', render: () => Promise.reject(new Error('boom')) }],
    });
    // Express recognizes error handlers by their four parameters.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    app.use(((err, _req, res, _next) => {
      res.status(503).send(err.message);
    }) as express.ErrorRequestHandler);
    const res = await botGet(app, '/p/a');
    expect([res.status, res.text]).toEqual([503, 'boom']);
  });

  it('does not call next() if the response was already sent', async () => {
    const fallback = jest.fn();
    const app = express();
    app.use((_req, res, next) => {
      next();
      res.send('timed out');
    });
    app.use(
      rendermw({ siteUrl: SITE, routes: [{ path: '/p/:slug', render: async () => payload() }] })
    );
    app.use(fallback);
    expect((await botGet(app, '/p/a')).text).toBe('timed out');
    await new Promise(setImmediate);
    expect(fallback).not.toHaveBeenCalled();
  });

  it('does not let the URL act as a console format string', async () => {
    const app = makeApp({
      routes: [{ path: '/p/:slug', render: () => Promise.reject(new Error('boom')) }],
    });
    await botGet(app, '/p/%d0%b0');
    expect(errorSpy.mock.calls[0][0]).toContain('/p/%%d0%%b0');
  });
});
