const express = require('express');
const rendermw = require('rendermw');
const { escapeHtml } = rendermw;

const siteUrl = 'https://example.com';

// Stand-in for your database.
const products = {
  'trail-runner': {
    name: 'Trail Runner',
    description: 'A light shoe for rough ground.',
    price: 120,
  },
  'road-racer': { name: 'Road Racer', description: 'A firm shoe for fast road miles.', price: 150 },
};

const app = express();

app.use(
  rendermw({
    siteUrl,
    debug: true,
    routes: [
      {
        path: '/products/:slug',
        render: async ({ slug }) => {
          const product = products[slug];
          // null passes the request on, so your app can send its own 404.
          if (!product) return null;

          const url = `${siteUrl}/products/${slug}`;
          return {
            title: product.name,
            description: product.description,
            canonical: url,
            ogType: 'product',
            schema: {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: product.name,
              offers: { '@type': 'Offer', price: product.price, priceCurrency: 'USD' },
            },
            breadcrumbs: [
              { name: 'Home', url: siteUrl },
              { name: product.name, url },
            ],
            html: `<main><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(product.description)}</p></main>`,
            trustedHtml: true,
          };
        },
      },
    ],
  })
);

// Everyone else gets your single-page app.
app.use((_req, res) => {
  res.vary('User-Agent').send('<!DOCTYPE html><div id="root"></div>');
});

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
