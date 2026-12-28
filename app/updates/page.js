import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import Icon from '@/components/Icon';
import { query } from '@/lib/db';
import { site } from '@/lib/site';

export const metadata = {
  title: `Important updates | ${site.name}`,
  description: `Notices and updates from ${site.name} about services, process changes and announcements.`,
};

// Read at request time so a new post appears without a rebuild.
export const dynamic = 'force-dynamic';

const fmt = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

async function getUpdates() {
  try {
    const { rows } = await query(
      `SELECT slug, title, summary, published_at
         FROM updates
        WHERE published_at IS NOT NULL AND published_at <= now()
        ORDER BY published_at DESC
        LIMIT 50`,
    );
    return rows;
  } catch (err) {
    // A notices page must not take the site down with it.
    console.error('could not load updates', err);
    return null;
  }
}

export default async function UpdatesPage() {
  const updates = await getUpdates();

  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="file" sm /></span>Notices</p>
          <h1>Important updates</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            Announcements and changes to our services. Anything that affects an open application is
            also sent to you directly.
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container">
          {updates === null && (
            <div className="hm-india__empty">
              <h2>Updates are temporarily unavailable.</h2>
              <p>We could not load the notices just now. Please try again shortly.</p>
              <Link className="btn btn--secondary" href="/contact">Contact us</Link>
            </div>
          )}

          {updates?.length === 0 && (
            <div className="hm-india__empty">
              <h2>No updates yet.</h2>
              <p>
                When we publish a notice it will appear here. Anything affecting your application is
                also sent to you directly.
              </p>
              <Link className="btn btn--primary" href="/apply/personal">
                Start a consultation<Icon name="arrow" className="btn__arrow" />
              </Link>
            </div>
          )}

          {updates && updates.length > 0 && (
            <ul className="updates" role="list">
              {updates.map((u) => (
                <li key={u.slug}>
                  <article className="update">
                    <time dateTime={u.published_at}>{fmt(u.published_at)}</time>
                    <h2>{u.title}</h2>
                    {u.summary && <p>{u.summary}</p>}
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </SiteChrome>
  );
}
