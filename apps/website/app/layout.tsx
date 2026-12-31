import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';
import { site } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: '%s | rendermw' },
  description: site.description,
  openGraph: { type: 'website', siteName: 'rendermw' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <header className="site-header">
          <Link className="brand" href="/">
            <Logo />
            rendermw
          </Link>
          <nav aria-label="Main">
            <Link href="/docs/getting-started">Docs</Link>
            <a href={site.npm}>npm</a>
            <a href={site.repo}>GitHub</a>
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            MIT licensed. Made by <a href="https://github.com/brighteyekid">Chandra Bhayal</a>.
          </p>
          <nav aria-label="Project">
            <a href={`${site.repo}/releases`}>Releases</a>
            <a href={`${site.repo}/issues`}>Issues</a>
            <a href={`${site.repo}/security/policy`}>Report a vulnerability</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
