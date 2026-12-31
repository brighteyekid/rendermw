import type { RequestHandler, Request, Response, NextFunction } from 'express';
import { isBot } from './detect.js';
import { RenderCache } from './cache.js';
import { buildShell } from './shell.js';
import type { RenderOptions, RenderRoute } from './types.js';

/**
 * Result of matching a request path against a route pattern.
 */
interface MatchResult {
  route: RenderRoute;
  params: Record<string, string>;
}

/**
 * Matches a concrete URL path against an Express-style route pattern.
 *
 * Supports `:param` segments. Returns extracted params on match, or `null` on mismatch.
 *
 * @param pattern - Route pattern e.g. "/products/:slug"
 * @param path    - Actual request path e.g. "/products/nike-shoes"
 * @returns Extracted params, or `null` if no match or a param is malformed percent-encoding.
 *
 * @example
 * matchPath('/products/:slug', '/products/nike-shoes'); // { slug: 'nike-shoes' }
 * matchPath('/products/:slug', '/blog/post');           // null
 */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternSegments = pattern.split('/').filter(Boolean);
  const pathSegments = path.split('/').filter(Boolean);

  if (patternSegments.length !== pathSegments.length) return null;

  const params: Record<string, string> = {};

  for (let i = 0; i < patternSegments.length; i++) {
    const ps = patternSegments[i];
    const us = pathSegments[i];

    if (ps.startsWith(':')) {
      try {
        params[ps.slice(1)] = decodeURIComponent(us);
      } catch {
        return null;
      }
    } else if (ps !== us) {
      return null;
    }
  }

  return params;
}

/**
 * Finds the first route in `routes` that matches `path`.
 *
 * @param routes - Array of user-defined RenderRoutes.
 * @param path   - The request path to match.
 * @returns A MatchResult with the matched route and extracted params, or `null`.
 */
function findRoute(routes: RenderRoute[], path: string): MatchResult | null {
  for (const route of routes) {
    const params = matchPath(route.path, path);
    if (params !== null) {
      return { route, params };
    }
  }
  return null;
}

/**
 * Sends rendered HTML with headers that keep shared caches from handing it to real users.
 */
function sendHtml(res: Response, html: string, source: 'cache' | 'fresh', routePath: string): void {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.vary('User-Agent');
  // Some CDNs ignore `Vary: User-Agent`, so shared caching has to be opted into upstream.
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'private');
  res.setHeader('X-Render-MW', source);
  res.setHeader('X-Render-Route', routePath);
  res.send(html);
}

/**
 * Creates Express middleware that serves complete HTML to bots.
 *
 * Returns an Express `RequestHandler` that:
 * 1. Calls `next()` immediately for requests that are not from a bot.
 * 2. For bot GET and HEAD requests, matches the URL against user-defined routes.
 * 3. Calls the route's `render()` function to get structured page data.
 * 4. Builds a complete SEO HTML document and returns it to the bot.
 * 5. Caches rendered HTML with a configurable TTL.
 *
 * @param options - Configuration object (routes, cache, TTL, siteUrl, debug).
 * @returns An Express `RequestHandler`.
 *
 * @example
 * import express from 'express';
 * import rendermw, { escapeHtml } from 'rendermw';
 *
 * const app = express();
 * app.use(rendermw({
 *   siteUrl: 'https://example.com',
 *   routes: [
 *     {
 *       path: '/products/:slug',
 *       render: async ({ slug }) => ({
 *         title: `${slug} — My Store`,
 *         description: 'Buy now.',
 *         canonical: `https://example.com/products/${slug}`,
 *         html: `<h1>${escapeHtml(slug)}</h1>`,
 *         trustedHtml: true,
 *       }),
 *     },
 *   ],
 * }));
 */
export default function rendermw(options: RenderOptions): RequestHandler {
  const {
    routes,
    cache: cacheEnabled = true,
    cacheTTL = 86400,
    maxEntries,
    bots: extraBots,
    siteUrl,
    forwardErrors = false,
    debug = false,
  } = options;

  const cache = new RenderCache(maxEntries);
  let warnedEscapedHtml = false;

  return async function rendermwHandler(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const ua = req.headers['user-agent'] ?? '';
    if (!isBot(ua, extraBots) || (req.method !== 'GET' && req.method !== 'HEAD')) {
      next();
      return;
    }

    const match = findRoute(routes, req.path);
    if (!match) {
      if (debug) {
        console.log(
          `[rendermw] ${new Date().toISOString()} | BOT | ${ua.slice(0, 80)} | ${req.path} | NO ROUTE`
        );
      }
      next();
      return;
    }

    const { route, params } = match;

    // Everything from here is inside the try: a rejection would be unhandled in Express 4.
    try {
      const query = req.query as Record<string, string>;
      // Host headers are not part of the key: render() never sees them, so they cannot change the output.
      const cacheKey = `${req.path}?${JSON.stringify(Object.entries(query).sort(([a], [b]) => (a < b ? -1 : 1)))}`;

      if (cacheEnabled) {
        const cached = cache.get(cacheKey);
        if (cached) {
          if (debug) {
            console.log(
              `[rendermw] ${new Date().toISOString()} | BOT | ${ua.slice(0, 80)} | ${req.path} | CACHE HIT | route: ${route.path}`
            );
          }
          sendHtml(res, cached, 'cache', route.path);
          return;
        }
      }

      const payload = await route.render(params, query);
      if (!payload) {
        next();
        return;
      }

      const html = buildShell(payload, siteUrl);

      if (!warnedEscapedHtml && payload.trustedHtml !== true && /<[a-z]/i.test(payload.html)) {
        warnedEscapedHtml = true;
        console.warn(
          `[rendermw] route ${route.path} returned markup in "html" without "trustedHtml: true", so it was escaped`
        );
      }

      if (cacheEnabled) {
        cache.set(cacheKey, html, cacheTTL);
      }

      if (debug) {
        console.log(
          `[rendermw] ${new Date().toISOString()} | BOT | ${ua.slice(0, 80)} | ${req.path} | CACHE MISS | route: ${route.path}`
        );
      }

      sendHtml(res, html, 'fresh', route.path);
    } catch (err) {
      // `%` is doubled because console.error treats its first argument as a format string.
      console.error(
        `[rendermw] ERROR rendering ${req.path.replace(/%/g, '%%')} (route: ${route.path}):`,
        err
      );
      if (!res.headersSent) next(forwardErrors ? err : undefined);
    }
  };
}

export type { Breadcrumb, RenderOptions, RenderPayload, RenderRoute } from './types.js';
export { isBot } from './detect.js';
export { RenderCache } from './cache.js';
export { buildJsonLd, buildBreadcrumbSchema } from './schema.js';
export { buildShell } from './shell.js';
export { escapeHtml } from './escape.js';

// Makes `require('rendermw')(...)` work, while keeping `.default` and the named exports.
module.exports = Object.assign(rendermw, exports);
Object.defineProperty(rendermw, '__esModule', { value: true });
