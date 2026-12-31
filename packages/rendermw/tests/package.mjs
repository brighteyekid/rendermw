// Checks the built package through its own `exports` map. Run `npm run build` first.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import rendermw, * as esm from 'rendermw';

const cjs = createRequire(import.meta.url)('rendermw');
const options = { siteUrl: 'https://example.com', routes: [] };

for (const factory of [rendermw, cjs, cjs.default]) {
  assert.equal(typeof factory(options), 'function');
}

assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort(), 'ESM and CJS exports differ');

// The same request has to work on every supported Express major version.
for (const name of ['express', 'express5']) {
  const { default: express } = await import(name);
  const app = express();
  app.use(
    rendermw({
      ...options,
      routes: [
        {
          path: '/p/:slug',
          render: async ({ slug }) => ({ title: slug, description: '', canonical: '/p', html: '' }),
        },
      ],
    })
  );
  app.use((_req, res) => res.send('app'));

  const server = app.listen(0);
  await once(server, 'listening');
  const get = async (path, userAgent) => {
    const url = `http://localhost:${server.address().port}${path}`;
    return (await fetch(url, { headers: { 'user-agent': userAgent } })).text();
  };

  assert.match(await get('/p/shoe?b=1&a=2', 'Googlebot'), /<title>shoe<\/title>/, name);
  assert.equal(await get('/p/shoe', 'Mozilla/5.0'), 'app', name);
  assert.equal(await get('/p/%E0%A4%A', 'Googlebot'), 'app', name);
  server.close();
}

console.log('package OK');
