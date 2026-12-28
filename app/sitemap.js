// Read SITE_URL at request time: these were being baked at build, so a deploy that
// sets SITE_URL only in the runtime env advertised localhost to crawlers.
export const dynamic = 'force-dynamic';

import { LEGAL_ORDER } from '@/lib/legal';
import { CARD_DETAILS } from '@/lib/cardDetails';

const base = () => process.env.SITE_URL || 'http://localhost:3000';

// Only public pages. /admin, /account, /login and the legal drafts are excluded —
// a sitemap that lists noindex pages wastes crawl budget and leaks structure.
export default function sitemap() {
  const now = new Date();

  const core = [
    ['', 1.0, 'weekly'],
    ['/company', 0.7, 'monthly'],
    ['/apply/personal', 0.9, 'monthly'],
    ['/apply/business', 0.9, 'monthly'],
    ['/faqs', 0.7, 'monthly'],
    ['/contact', 0.6, 'monthly'],
    ['/updates', 0.5, 'weekly'],
    ['/support/new', 0.4, 'yearly'],
    ['/support/track', 0.4, 'yearly'],
  ].map(([path, priority, changeFrequency]) => ({
    url: `${base()}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  const cards = Object.keys(CARD_DETAILS).map((kind) => ({
    url: `${base()}/cards/${kind}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...core, ...cards];
}

// Exported so a test can assert the legal drafts stay out while they are noindex.
export const EXCLUDED = ['/admin', '/account', '/login', ...LEGAL_ORDER.map((s) => `/legal/${s}`)];
