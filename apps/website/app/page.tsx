import type { Metadata } from 'next';
import Link from 'next/link';
import { CopyButton } from '@/components/copy-button';
import { RequestDemo } from '@/components/request-demo';
import { highlight } from '@/lib/highlight';
import { site } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const INSTALL = 'npm install rendermw';

const SETUP = `app.use(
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
            canonical: \`https://example.com/products/\${slug}\`,
            html: \`<h1>\${escapeHtml(product.name)}</h1>\`,
            trustedHtml: true,
          };
        },
      },
    ],
  })
);`;

export default async function HomePage() {
  const setup = await highlight(SETUP, 'js');

  return (
    <main id="content" className="home">
      <div className="hero">
        <h1>Complete HTML for bots. Your app for everyone else.</h1>
        <div>
          <p>
            Many crawlers and link previews never run your JavaScript, so a single-page app looks
            empty to them. rendermw is Express middleware that sends them a finished page.
          </p>
          <div className="actions">
            <Link className="button" href="/docs/getting-started">
              Get started
            </Link>
            <div className="install">
              <code>{INSTALL}</code>
              <CopyButton text={INSTALL} />
            </div>
          </div>
        </div>
      </div>

      <RequestDemo />
      <p className="demo-note">
        This runs the real middleware in your browser. Change either field to send a new request.
      </p>

      <section className="split">
        <div>
          <h2>Describe the page, not the markup around it</h2>
          <p>
            Return the data for each route. rendermw writes the title, canonical link, Open Graph
            and Twitter tags, and JSON-LD.
          </p>
          <p>
            Your frontend does not change. If a page is missing or <code>render()</code> fails, the
            request goes to your app.
          </p>
          <Link href="/docs/api-reference">Read the API reference</Link>
        </div>
        <div className="code" dangerouslySetInnerHTML={{ __html: setup }} />
      </section>

      <section className="facts">
        <h2>Built to sit in front of every request</h2>
        <dl>
          <div>
            <dt>Fast for people</dt>
            <dd>
              A request that is not from a bot costs about 0.36 µs.{' '}
              <Link href="/docs/performance">See the measurements</Link>
            </dd>
          </div>
          <div>
            <dt>Escaped by default</dt>
            <dd>
              Text, attributes and JSON-LD are escaped, and unsafe URLs are left out.{' '}
              <Link href="/docs/security">Read about security</Link>
            </dd>
          </div>
          <div>
            <dt>Bounded cache</dt>
            <dd>
              Pages are cached in memory up to a limit you set, and kept out of CDNs unless you
              choose otherwise. <Link href="/docs/caching">Read about caching</Link>
            </dd>
          </div>
          <div>
            <dt>Nothing extra to run</dt>
            <dd>No headless browser, no outside service and no runtime dependencies.</dd>
          </div>
        </dl>
      </section>

      <section className="fit">
        <h2>When to use it</h2>
        <p>
          Use rendermw for a single-page app on Express that you cannot rewrite right now. Google
          calls dynamic rendering{' '}
          <a href="https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering">
            a workaround and not a long-term solution
          </a>
          , so for a new project, choose a framework that renders on the server.
        </p>
        <p>
          Found a problem? <a href={`${site.repo}/issues`}>Open an issue on GitHub</a>.
        </p>
      </section>
    </main>
  );
}
