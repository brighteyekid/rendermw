---
title: Caching and CDNs
description: How the built-in cache works, and how to run rendermw behind a CDN safely.
---

## The built-in cache

Rendered pages are kept in memory, so `render()` does not run for every bot request.

- The key is the path plus the query parameters, sorted by name. `?a=1&b=2` and `?b=2&a=1` share an entry.
- The cache holds up to `maxEntries` pages. When it is full, the least recently used page is removed.
- A page expires after `cacheTTL` seconds.
- Each process has its own cache, and a restart empties it.

`render()` never receives the request's host. If one server handles several domains, create one middleware per domain.

To share data between processes, cache inside `render()`:

```js
render: async ({ slug }) => {
  const key = `bot:product:${slug}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const page = await loadProductPage(slug);
  await redis.set(key, JSON.stringify(page), 'EX', 3600);
  return page;
};
```

## Behind a CDN

One URL now has two responses, so a CDN must not mix them up. By default rendermw sends `Cache-Control: private`, which tells CDNs not to store bot pages.

`Vary: User-Agent` alone is not enough, because several CDNs do not use it to separate cached responses by default.

To let your CDN cache bot pages:

1. Configure the CDN's cache key so that bots and people are separate.
2. Set `Cache-Control` before rendermw. It keeps a value that is already there.

```js
const { isBot } = require('rendermw');

app.use((req, res, next) => {
  if (isBot(req.headers['user-agent'])) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
  next();
});

app.use(rendermw(options));
```

Also check that your CDN passes the visitor's User-Agent to your server. Some replace it by default, and then rendermw cannot recognize any bots.
