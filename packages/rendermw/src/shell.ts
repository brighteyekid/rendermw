import type { RenderPayload } from './types.js';
import { buildJsonLd, buildBreadcrumbSchema } from './schema.js';
import { escapeHtml, sanitizeUrl } from './escape.js';

/**
 * Resolves an image URL to an absolute URL.
 * An http(s) URL is returned as-is. For a path, `siteUrl` is prepended (with no
 * double slashes). Returns `null` for any other scheme or an unsafe URL.
 *
 * @param image   - The image path or URL.
 * @param siteUrl - The base site URL (e.g. "https://example.com").
 */
function resolveImageUrl(image: string, siteUrl: string): string | null {
  const isBarePath = !/^(?:\/|[a-z][a-z\d+.-]*:)/i.test(image);
  const url = sanitizeUrl(isBarePath ? `/${image}` : image);
  if (!url?.startsWith('/')) return url;

  const base = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
  return `${base}${url}`;
}

/**
 * Builds a complete, valid HTML document string for serving to bots.
 *
 * Includes all required SEO elements:
 * - Charset, viewport, title, description, canonical
 * - Robots meta tag optimised for rich results
 * - Open Graph tags (og:title, og:description, og:url, og:type, og:image)
 * - Twitter Card tags
 * - JSON-LD structured data (user-provided schema + auto-generated BreadcrumbList)
 * - The body provided in `payload.html`, escaped unless `payload.trustedHtml` is `true`
 *
 * Every text and attribute value is HTML-escaped. Unsafe URLs are left out.
 *
 * @param payload  - The data returned by a route's `render()` function.
 * @param siteUrl  - The base site URL used to resolve relative image paths.
 * @returns A complete `<!DOCTYPE html>` string.
 */
export function buildShell(payload: RenderPayload, siteUrl: string): string {
  const title = escapeHtml(payload.title);
  const description = escapeHtml(payload.description);
  const canonical = escapeHtml(sanitizeUrl(payload.canonical));
  const lang = escapeHtml(payload.lang ?? 'en');
  const ogType = escapeHtml(payload.ogType ?? 'website');
  const absoluteOgImage = payload.ogImage
    ? escapeHtml(resolveImageUrl(payload.ogImage, siteUrl))
    : '';
  const body = payload.trustedHtml === true ? payload.html : escapeHtml(payload.html);

  // Collect all JSON-LD script tags
  const schemaTags: string[] = [];

  if (payload.schema) {
    schemaTags.push(buildJsonLd(payload.schema));
  }

  if (payload.breadcrumbs && payload.breadcrumbs.length > 0) {
    schemaTags.push(buildJsonLd(buildBreadcrumbSchema(payload.breadcrumbs)));
  }

  const canonicalLink = canonical ? `  <link rel="canonical" href="${canonical}">\n` : '';

  const ogUrlMeta = canonical ? `  <meta property="og:url" content="${canonical}">\n` : '';

  const ogImageMeta = absoluteOgImage
    ? `  <meta property="og:image" content="${absoluteOgImage}">\n`
    : '';

  const twitterImageMeta = absoluteOgImage
    ? `  <meta name="twitter:image" content="${absoluteOgImage}">\n`
    : '';

  const schemaBlock =
    schemaTags.length > 0
      ? schemaTags
          .map((tag) =>
            tag
              .split('\n')
              .map((line) => `  ${line}`)
              .join('\n')
          )
          .join('\n')
      : '';

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${description}">
${canonicalLink}  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">

  <!-- Open Graph -->
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
${ogUrlMeta}  <meta property="og:type" content="${ogType}">
${ogImageMeta}
  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
${twitterImageMeta}${schemaBlock ? `\n${schemaBlock}\n` : ''}
</head>
<body>
${body}
</body>
</html>`;
}
