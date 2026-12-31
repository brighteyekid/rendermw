---
title: Getting started
description: Install rendermw, describe your first page, and check what bots receive.
---

rendermw is Express middleware for single-page apps. When a search or social bot requests a page, it answers with a complete HTML document. For everyone else it calls `next()`, and your app responds as usual.

## Requirements

- Node.js 18 or later
- Express 4 or 5

## Install

```bash
npm install rendermw express
```

TypeScript types are included.

## Describe a page

Add rendermw before the handler that serves your app. Each route has a path and a `render()` function that returns the data for that page.

```js
const express = require('express');
const rendermw = require('rendermw');
const { escapeHtml } = rendermw;

const app = express();

app.use(
  rendermw({
    siteUrl: 'https://example.com',
    routes: [
      {
        path: '/products/:slug',
        render: async ({ slug }) => {
          const product = await db.products.findBySlug(slug);
          if (!product) return null;

          return {
            title: product.name,
            description: product.description,
            canonical: `https://example.com/products/${slug}`,
            html: `<h1>${escapeHtml(product.name)}</h1>`,
            trustedHtml: true,
          };
        },
      },
    ],
  })
);

app.use((_req, res) => {
  res.vary('User-Agent').sendFile('index.html', { root: './dist' });
});

app.listen(3000);
```

Two details matter here:

- **`trustedHtml: true`** tells rendermw to insert `html` as markup. Without it, `html` is shown as plain text. Escape every value you put inside, as [Security](./04-security.md) explains.
- **`res.vary('User-Agent')`** on your own response stops a cache from storing the app shell and serving it to bots.

If you use ES modules, import it like this:

```js
import rendermw, { escapeHtml } from 'rendermw';
```

## Check the result

Request the same page as a bot and as a browser:

```bash
curl -A Googlebot http://localhost:3000/products/your-slug
curl http://localhost:3000/products/your-slug
```

The first response is the rendered page and has an `X-Render-MW` header. The second is your app.

## Is dynamic rendering right for you?

Google describes dynamic rendering as [a workaround and not a long-term solution](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering), and recommends server-side rendering, static rendering or hydration instead. If you are starting a new project, choose one of those.

rendermw is for an existing single-page app on Express that you cannot rewrite now, or for link previews on social apps that do not run JavaScript.

Give bots the same content that people see. Showing them something different is cloaking, which breaks search engine rules.
