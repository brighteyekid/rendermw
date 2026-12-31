<div align="center">
  <a href="https://rendermw.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://rendermw.vercel.app/logo-dark.svg">
      <img alt="rendermw logo" src="https://rendermw.vercel.app/logo-light.svg" height="96">
    </picture>
  </a>
  <h1>rendermw</h1>

<a href="https://www.npmjs.com/package/rendermw"><img alt="npm version" src="https://img.shields.io/npm/v/rendermw.svg?style=for-the-badge&labelColor=000000"></a>
<a href="https://github.com/brighteyekid/rendermw/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/brighteyekid/rendermw/ci.yml?branch=main&style=for-the-badge&labelColor=000000&label=CI"></a>
<a href="https://github.com/brighteyekid/rendermw/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/npm/l/rendermw.svg?style=for-the-badge&labelColor=000000"></a>

</div>

rendermw is Express middleware for single-page apps. Search and social bots get a complete HTML page with metadata and structured data. Everyone else gets your app, unchanged.

It has no runtime dependencies and does not run a browser. You describe each page with a function that returns its data.

## Getting started

```bash
npm install rendermw express
```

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
          if (!product) return null; // your app handles it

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

Check it with `curl -A Googlebot http://localhost:3000/products/your-slug`.

## Documentation

Visit [rendermw.vercel.app/docs](https://rendermw.vercel.app/docs/getting-started) for the full documentation:

- [Getting started](https://rendermw.vercel.app/docs/getting-started)
- [API reference](https://rendermw.vercel.app/docs/api-reference)
- [Caching and CDNs](https://rendermw.vercel.app/docs/caching)
- [Security](https://rendermw.vercel.app/docs/security)
- [Performance](https://rendermw.vercel.app/docs/performance)

## Contributing

See the [contribution guide](https://github.com/brighteyekid/rendermw/blob/main/contributing.md). Everyone taking part is expected to follow the [code of conduct](https://github.com/brighteyekid/rendermw/blob/main/CODE_OF_CONDUCT.md).

## Security

Please report vulnerabilities privately, as described in the [security policy](https://github.com/brighteyekid/rendermw/blob/main/SECURITY.md).

## License

[MIT](https://github.com/brighteyekid/rendermw/blob/main/LICENSE)
