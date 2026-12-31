---
title: API reference
description: Every option, payload field, response header and exported function.
---

## `rendermw(options)`

Returns an Express request handler. It only handles `GET` and `HEAD` requests from bots. Everything else goes to `next()`.

| Option          | Type            | Default  | Description                                                                                               |
| --------------- | --------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `siteUrl`       | `string`        | Required | Base URL of your site. Used to make `ogImage` paths absolute.                                             |
| `routes`        | `RenderRoute[]` | Required | Pages to render for bots. The first match wins.                                                           |
| `cache`         | `boolean`       | `true`   | Keep rendered pages in memory.                                                                            |
| `cacheTTL`      | `number`        | `86400`  | How long a page stays cached, in seconds.                                                                 |
| `maxEntries`    | `number`        | `1000`   | Maximum number of cached pages.                                                                           |
| `bots`          | `string[]`      | `[]`     | More User-Agent substrings to treat as bots. Case does not matter.                                        |
| `forwardErrors` | `boolean`       | `false`  | Send `render()` errors to your Express error handler. By default they are logged and the request goes on. |
| `debug`         | `boolean`       | `false`  | Log every bot request to the console.                                                                     |

## Routes

| Field    | Type                                                | Description                                              |
| -------- | --------------------------------------------------- | -------------------------------------------------------- |
| `path`   | `string`                                            | Path pattern, such as `/products/:slug`.                 |
| `render` | `(params, query) => Promise<RenderPayload \| null>` | Returns the page data, or `null` to pass the request on. |

A pattern matches when it has the same number of segments as the path. `:name` matches one segment and is URL-decoded. A segment with broken encoding does not match.

| Pattern           | Path             | Result             |
| ----------------- | ---------------- | ------------------ |
| `/`               | `/`              | `{}`               |
| `/products/:slug` | `/products/shoe` | `{ slug: 'shoe' }` |
| `/products/:slug` | `/products/a/b`  | No match           |

`query` is Express's `req.query`. A value can be an array or an object if the visitor sends one, so check it before you use it.

## Page data

| Field         | Type                 | Default     | Description                                                       |
| ------------- | -------------------- | ----------- | ----------------------------------------------------------------- |
| `title`       | `string`             | Required    | Page title, also used for Open Graph and Twitter cards.           |
| `description` | `string`             | Required    | Meta description, also used for Open Graph and Twitter cards.     |
| `canonical`   | `string`             | Required    | Canonical URL and `og:url`. An `http(s)://` URL or a `/path`.     |
| `html`        | `string`             | Required    | Page body. Shown as plain text unless `trustedHtml` is `true`.    |
| `trustedHtml` | `boolean`            | `false`     | Insert `html` as markup.                                          |
| `ogImage`     | `string`             | None        | Preview image. A path is joined to `siteUrl`.                     |
| `ogType`      | `string`             | `"website"` | Open Graph type, such as `article` or `product`.                  |
| `schema`      | `object \| object[]` | None        | JSON-LD structured data. Each array item gets its own script tag. |
| `breadcrumbs` | `Breadcrumb[]`       | None        | `{ name, url }` items, output as a JSON-LD `BreadcrumbList`.      |
| `lang`        | `string`             | `"en"`      | Language of the page.                                             |

## Response headers

| Header                   | Value                      | Notes                                       |
| ------------------------ | -------------------------- | ------------------------------------------- |
| `Content-Type`           | `text/html; charset=utf-8` |                                             |
| `X-Content-Type-Options` | `nosniff`                  |                                             |
| `Vary`                   | `User-Agent`               | Added to any value already set.             |
| `Cache-Control`          | `private`                  | Only if you have not set the header before. |
| `X-Render-MW`            | `fresh` or `cache`         | Whether `render()` ran for this response.   |
| `X-Render-Route`         | `/products/:slug`          | The pattern that matched.                   |

## Exported functions

| Export                               | Description                                                  |
| ------------------------------------ | ------------------------------------------------------------ |
| `escapeHtml(value)`                  | Escapes a value for HTML text or a quoted attribute.         |
| `isBot(userAgent, extraBots?)`       | Whether a User-Agent belongs to a known bot.                 |
| `matchPath(pattern, path)`           | Returns the params, or `null` if the path does not match.    |
| `buildShell(payload, siteUrl)`       | Builds the full HTML document.                               |
| `buildJsonLd(schema)`                | Builds JSON-LD script tags.                                  |
| `buildBreadcrumbSchema(breadcrumbs)` | Builds a `BreadcrumbList` object.                            |
| `RenderCache`                        | The cache class: `get`, `set`, `delete`, `clear` and `size`. |

The types `RenderOptions`, `RenderRoute`, `RenderPayload` and `Breadcrumb` are exported too.

## Bots detected

- **Search:** Googlebot, Google-InspectionTool, Mediapartners-Google, AdsBot-Google, APIs-Google, Google Favicon, Bingbot, Slurp, DuckDuckBot, Baiduspider, YandexBot, Sogou, Exabot, Applebot
- **Social:** facebookexternalhit, Facebot, Twitterbot, LinkedInBot, WhatsApp, TelegramBot, Discordbot, Slackbot, Pinterestbot
- **SEO and auditing:** SemrushBot, AhrefsBot, MJ12bot, DotBot, Screaming Frog, GTmetrix, Lighthouse

Anyone can send a bot's User-Agent, so never use this check to protect private content.
