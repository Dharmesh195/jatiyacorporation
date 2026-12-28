// Read SITE_URL at request time: these were being baked at build, so a deploy that
// sets SITE_URL only in the runtime env advertised localhost to crawlers.
export const dynamic = 'force-dynamic';

const base = () => process.env.SITE_URL || 'http://localhost:3000';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Nothing here should ever be crawled: member data, staff tooling, and the
        // endpoints a crawler could trigger by following a link.
        disallow: ['/admin', '/admin/', '/account', '/login', '/api/', '/legal/'],
      },
    ],
    sitemap: `${base()}/sitemap.xml`,
    host: base(),
  };
}
