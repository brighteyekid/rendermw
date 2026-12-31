// Compiled by `test:package` against the built package, as an ES module consumer.
import rendermw, { escapeHtml, type RenderOptions } from 'rendermw';

const options: RenderOptions = { siteUrl: 'https://example.com', routes: [], maxEntries: 10 };
rendermw(options);
rendermw({
  siteUrl: 'https://example.com',
  routes: [{ path: '/:name', render: async ({ name }) => (escapeHtml(name) ? null : null) }],
});

// @ts-expect-error: fails to compile if the types ever fall back to `any`.
rendermw({ siteUrl: 1 });
