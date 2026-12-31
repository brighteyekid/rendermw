/**
 * Micro-benchmarks of the built package. Run `pnpm build` first, then `pnpm bench`.
 * Exits with code 1 if the real-user pass-through reaches 1 µs.
 */

const { performance } = require('perf_hooks');

const rendermw = require('rendermw');
const { isBot, RenderCache, buildShell, matchPath } = rendermw;

const ITERATIONS = 500_000;
const WARMUP = 10_000;

const GREEN = '\x1b[32m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';

function bench(label, fn, iterations = ITERATIONS) {
  // warmup
  for (let i = 0; i < WARMUP; i++) fn();

  // measure: median of 10 equal batches, so a GC pause or a busy machine does not skew it
  const batch = iterations / 10;
  const samples = [];
  for (let s = 0; s < 10; s++) {
    const start = performance.now();
    for (let i = 0; i < batch; i++) fn();
    samples.push(((performance.now() - start) * 1_000_000) / batch);
  }
  samples.sort((a, b) => a - b);

  const nsPerOp = (samples[4] + samples[5]) / 2;
  return { label, nsPerOp, opsPerSec: Math.round(1e9 / nsPerOp) };
}

function printResult(r) {
  const ns =
    r.nsPerOp < 1000 ? `${r.nsPerOp.toFixed(1)} ns/op` : `${(r.nsPerOp / 1000).toFixed(2)} µs/op`;
  const ops = `${(r.opsPerSec / 1_000_000).toFixed(2)}M ops/sec`;
  console.log(
    `  ${CYAN}${r.label.padEnd(45)}${RESET}` +
      `${GREEN}${ns.padStart(14)}${RESET}` +
      `${YELLOW}${ops.padStart(20)}${RESET}`
  );
}

// ── Fixtures ────────────────────────────────────────────────────────────────

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
const GOOGLEBOT_UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const TWITTER_UA = 'Twitterbot/1.0';

const payload = {
  title: 'Nike Air Max 270 — My Store',
  description: 'Experience the biggest Air unit yet with the Nike Air Max 270.',
  canonical: 'https://mystore.com/products/nike-air-max',
  ogImage: '/images/nike-air-max.jpg',
  ogType: 'product',
  schema: {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Nike Air Max 270',
    offers: { '@type': 'Offer', price: '150', priceCurrency: 'USD' },
  },
  breadcrumbs: [
    { name: 'Home', url: 'https://mystore.com' },
    { name: 'Products', url: 'https://mystore.com/products' },
    { name: 'Nike Air Max 270', url: 'https://mystore.com/products/nike-air-max' },
  ],
  html: '<main><h1>Nike Air Max 270</h1><p>Experience the biggest Air unit yet.</p></main>',
  trustedHtml: true,
};

const cache = new RenderCache();
cache.set('/products/nike-air-max', '<html>cached</html>', 3600);

const middleware = rendermw({
  siteUrl: 'https://mystore.com',
  routes: [{ path: '/', render: async () => payload }],
});
const userReq = { method: 'GET', path: '/', headers: { 'user-agent': CHROME_UA } };
const next = () => {};

// ── Run benchmarks ───────────────────────────────────────────────────────────

console.log();
console.log(
  `${BOLD}rendermw benchmark${RESET}  ${DIM}(${ITERATIONS.toLocaleString()} iterations each, median)${RESET}`
);
console.log();
console.log(`  ${'Benchmark'.padEnd(45)}${'Speed'.padStart(14)}${'Throughput'.padStart(20)}`);
console.log('  ' + '─'.repeat(79));

const passThrough = bench('middleware — real-user pass-through', () =>
  middleware(userReq, {}, next)
);

const results = [
  passThrough,
  bench('isBot() — non-bot (Chrome UA)', () => isBot(CHROME_UA)),
  bench('isBot() — Googlebot', () => isBot(GOOGLEBOT_UA)),
  bench('isBot() — Twitterbot', () => isBot(TWITTER_UA)),
  bench('isBot() — with 5 extra custom bots', () => isBot(CHROME_UA, ['a', 'b', 'c', 'd', 'e'])),
  bench('RenderCache.get() — hit', () => cache.get('/products/nike-air-max')),
  bench('RenderCache.get() — miss', () => cache.get('/products/not-exist')),
  bench(
    'RenderCache.set() — new key',
    (() => {
      let i = 0;
      return () => cache.set(`/k${i++}`, '<html/>', 60);
    })()
  ),
  bench('matchPath() — no match', () => matchPath('/products/:slug', '/blog/hello')),
  bench('matchPath() — match, 1 param', () =>
    matchPath('/products/:slug', '/products/nike-air-max')
  ),
  bench('matchPath() — match, 2 params', () => matchPath('/shop/:cat/:id', '/shop/shoes/12345')),
  bench(
    'buildShell() — title+desc+canonical',
    () =>
      buildShell(
        {
          title: 'T',
          description: 'D',
          canonical: 'https://x.com/',
          html: '<h1>T</h1>',
          trustedHtml: true,
        },
        'https://x.com'
      ),
    100_000
  ),
  bench(
    'buildShell() — full payload (schema+breadcrumbs+ogImage)',
    () => buildShell(payload, 'https://mystore.com'),
    100_000
  ),
];

results.forEach(printResult);

console.log();
console.log(
  `  ${DIM}Measured on Node.js ${process.version} — ${process.platform} ${process.arch}${RESET}`
);
console.log();

if (passThrough.nsPerOp >= 1000) {
  console.error(
    `  FAIL: real-user pass-through took ${passThrough.nsPerOp.toFixed(0)} ns, the limit is 1000 ns`
  );
  process.exitCode = 1;
}
