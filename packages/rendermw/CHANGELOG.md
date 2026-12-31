# Changelog

## 0.2.0

This release fixes a remote crash and several HTML injection bugs. Everyone on 0.1.x should upgrade, but read the breaking changes first.

### Breaking changes

- **`payload.html` is escaped unless you set `trustedHtml: true`.** Without the flag, bots see your markup as plain text. To upgrade, add `trustedHtml: true` to each payload that returns markup, and wrap user or database values inside it in the new `escapeHtml()`. rendermw logs one warning if it escapes markup.
- **`title`, `description` and the other text fields are now escaped.** Remove any escaping you do yourself, or it will be applied twice.
- **Unsafe URLs are left out.** `canonical`, `ogImage` and breadcrumb URLs must be `http(s)://` or a `/path`. For `ogImage`, a bare path such as `images/a.jpg` still works.
- **Bot responses send `Cache-Control: private`** unless you set the header before rendermw. If a CDN caches your bot pages, see the README section on CDN caching.
- **Only `GET` and `HEAD` are handled.** Bot requests with other methods used to receive HTML instead of reaching your handlers.
- **The cache holds at most 1000 pages by default.** Change it with `maxEntries`.

### Security

- Fixed a remote crash: one bot request with malformed percent-encoding, such as `/products/%E0%A4%A`, stopped the Node.js process.
- Fixed HTML injection through `title`, `description`, `canonical`, `ogImage`, `ogType` and `lang`.
- Fixed `</script>` breakout from JSON-LD.
- Fixed unbounded cache growth from unique query strings.
- Added `Vary: User-Agent` and `X-Content-Type-Options: nosniff` to bot responses.
- Only the first 1024 characters of the User-Agent are scanned.

### Fixed

- `require('rendermw')` and the ESM default import now return the middleware function, as documented. Both used to fail with "rendermw is not a function". `require('rendermw').default` still works.
- A `NaN` TTL no longer caches a page forever. A TTL that is not positive stores nothing.
- An empty string in `bots` no longer treats every visitor as a bot.
- `next()` is no longer called after a response has already been sent.
- Error logs show the full error when the URL contains `%`.
- The README's CDN example crashed the server, and its catch-all route did not work in Express 5. Both are corrected.

### Added

- `render()` can return `null` to pass the request on, so your app can send its own 404.
- `forwardErrors` sends `render()` errors to your Express error handler.
- `maxEntries` limits the cache, and `escapeHtml()` is exported.

### Changed

- Detecting a real user is about 3x faster.
- Added a native ESM entry point with its own types.
- Images and source maps are no longer in the npm package.
- Removed the `_matchPath` export. Use `matchPath`.
- Node.js 18 or later is required.
