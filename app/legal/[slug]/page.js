import { notFound } from 'next/navigation';
import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import Icon from '@/components/Icon';
import { LEGAL_PAGES, LEGAL_ORDER, legalNav } from '@/lib/legal';
import { site } from '@/lib/site';

export function generateStaticParams() {
  return LEGAL_ORDER.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug];
  if (!page) return {};
  return {
    title: `${page.title} | ${site.name}`,
    description: page.summary,
    robots: 'noindex, follow',   // drafts stay out of search until they are signed off
  };
}

const fmt = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export default async function LegalPage({ params }) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug];
  if (!page) notFound();

  const nav = legalNav();
  const reviewCount = page.sections
    .flatMap(([, paras]) => paras)
    .filter((p) => p.includes('[REVIEW]')).length;

  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="shield" sm /></span>Legal</p>
          <h1>{page.title}</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>{page.summary}</p>
          <p className="form-hint" style={{ marginTop: 'var(--space-4)' }}>
            Last updated {fmt(page.updated)}
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container legal">
          <aside className="legal__nav">
            <h2 className="legal__nav-title">Legal pages</h2>
            <ul role="list">
              {nav.map((n) => (
                <li key={n.slug}>
                  <Link href={`/legal/${n.slug}`} aria-current={n.slug === slug ? 'page' : undefined}>
                    {n.title}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>

          <article className="legal__body">
            <div className="legal__draft" role="note">
              <b>Draft — not yet in force.</b>
              <p>
                This text is a structural draft prepared during development. It has not been
                reviewed by a legal advisor and does not bind {site.name} or you.
                {reviewCount > 0 && ` ${reviewCount} point${reviewCount === 1 ? '' : 's'} on this page still need${reviewCount === 1 ? 's' : ''} a decision, marked below.`}
              </p>
            </div>

            {page.sections.map(([heading, paragraphs]) => (
              <section key={heading}>
                <h2>{heading}</h2>
                {paragraphs.map((p) =>
                  p.includes('[REVIEW]') ? (
                    <p className="legal__review" key={p}>
                      <span className="legal__review-tag">Needs a decision</span>
                      {p.replace('[REVIEW] ', '').replace('[REVIEW]', '')}
                    </p>
                  ) : (
                    <p key={p}>{p}</p>
                  ),
                )}
              </section>
            ))}

            <section>
              <h2>Questions about this page</h2>
              <p>
                Write to <a href={`mailto:${site.email}`}>{site.email}</a> or call{' '}
                <a href={site.phoneHref}>{site.phone}</a>. For anything you want tracked,{' '}
                <Link href="/support/new">raise a request</Link>.
              </p>
            </section>
          </article>
        </div>
      </section>
    </SiteChrome>
  );
}
