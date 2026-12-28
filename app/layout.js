import { Inter, Manrope } from 'next/font/google';
import './variables.css';
import './style.css';
import { site } from '@/lib/site';
import IconSprite from '@/components/IconSprite';
import PageBehaviour from '@/components/PageBehaviour';
import CookieConsent from '@/components/CookieConsent';
import Analytics from '@/components/Analytics';

// Self-hosted at build time: no render-blocking request to fonts.googleapis.com, no
// third-party connection before consent, and the files are preloaded automatically.
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-inter',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-manrope',
});

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  alternates: { canonical: '/' },
  title: `${site.name} | Personal & Business Financial Consultation, PAN India`,
  description:
    `Personal and business financial consultation from ${site.name}. Apply online, explore service cards, ` +
    'estimate your EMI and get guidance on your next steps — across India.',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    siteName: site.name,
    locale: 'en_IN',
    title: `${site.name} | Personal & Business Financial Consultation, PAN India`,
  },
};

export const viewport = { themeColor: '#0C5644' };

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={`js ${inter.variable} ${manrope.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FinancialService',
              name: site.name.toUpperCase(),
              telephone: site.phone,
              email: site.email,
              areaServed: 'IN',
              description: 'Personal and business financial consultation in India.',
            }),
          }}
        />
      </head>
      <body id="top">
        <a className="skip-link" href="#main">Skip to content</a>
        <IconSprite />
        {children}
        <PageBehaviour />
        <CookieConsent />
        <Analytics />
      </body>
    </html>
  );
}
