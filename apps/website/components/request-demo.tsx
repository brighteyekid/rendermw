'use client';

import { useEffect, useState } from 'react';
import rendermw, { escapeHtml, isBot } from 'rendermw';

const AGENTS = [
  {
    name: 'Googlebot',
    value: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  },
  { name: 'Slack', value: 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)' },
  {
    name: 'Chrome',
    value:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  },
];

const APP_SHELL = `<!DOCTYPE html>
<html>
<body>
  <div id="root"></div>
  <script src="/bundle.js"></script>
</body>
</html>`;

const middleware = rendermw({
  siteUrl: 'https://example.com',
  routes: [
    {
      path: '/products/:name',
      render: async ({ name }) => ({
        title: name,
        description: `Buy ${name} online.`,
        canonical: `https://example.com/products/${encodeURIComponent(name)}`,
        ogImage: '/images/product.jpg',
        schema: { '@context': 'https://schema.org', '@type': 'Product', name },
        html: `<main>\n  <h1>${escapeHtml(name)}</h1>\n</main>`,
        trustedHtml: true,
      }),
    },
  ],
});

interface Result {
  fromMiddleware: boolean;
  headers: [string, string][];
  body: string;
}

/** Runs the real middleware against minimal stand-ins for Express's request and response. */
function send(path: string, userAgent: string): Promise<Result> {
  return new Promise((resolve) => {
    const headers = new Map<string, string>();
    const res = {
      headersSent: false,
      getHeader: (name: string) => headers.get(name),
      setHeader: (name: string, value: string) => headers.set(name, value),
      vary: (name: string) => headers.set('Vary', name),
      send: (body: string) => resolve({ fromMiddleware: true, headers: [...headers], body }),
    };
    const req = { method: 'GET', path, query: {}, headers: { 'user-agent': userAgent } };

    void middleware(req as never, res as never, () =>
      resolve({
        fromMiddleware: false,
        headers: [
          ['Content-Type', 'text/html; charset=utf-8'],
          ['Vary', 'User-Agent'],
        ],
        body: APP_SHELL,
      })
    );
  });
}

export function RequestDemo() {
  const [product, setProduct] = useState('Trail Runner');
  const [userAgent, setUserAgent] = useState(AGENTS[0].value);
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    let current = true;
    void send(`/products/${encodeURIComponent(product)}`, userAgent).then((next) => {
      if (current) setResult(next);
    });
    return () => {
      current = false;
    };
  }, [product, userAgent]);

  return (
    <section className="demo" aria-label="Try a request">
      <div className="demo-request">
        <div className="field">
          <label htmlFor="product">Product name in the URL</label>
          <div className="input">
            <span aria-hidden="true">/products/</span>
            <input
              id="product"
              value={product}
              onChange={(event) => setProduct(event.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => setProduct('</title><script>alert(1)</script>')}
          >
            Try an injection attempt
          </button>
        </div>
        <div className="field">
          <label htmlFor="user-agent">User-Agent</label>
          <div className="input">
            <input
              id="user-agent"
              value={userAgent}
              onChange={(event) => setUserAgent(event.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <div className="presets" role="group" aria-label="User-Agent examples">
            {AGENTS.map((agent) => (
              <button
                key={agent.name}
                type="button"
                aria-pressed={agent.value === userAgent}
                onClick={() => setUserAgent(agent.value)}
              >
                {agent.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="demo-response">
        <p className="verdict" aria-live="polite">
          {!result
            ? 'Loading the demo'
            : result.fromMiddleware
              ? 'Bot: rendermw sends the complete page'
              : isBot(userAgent)
                ? 'Bot, but no route matches: your app answers'
                : 'Not a bot: your app answers'}
        </p>
        {/* Scrollable, so it must be reachable by keyboard. */}
        <pre tabIndex={0} aria-label="Response">
          {result?.headers.map(([name, value]) => (
            <span className="header-line" key={name}>
              {name}: <b>{value}</b>
              {'\n'}
            </span>
          ))}
          {result && `\n${result.body}`}
        </pre>
      </div>
    </section>
  );
}
