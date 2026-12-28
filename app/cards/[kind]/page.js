import { notFound } from 'next/navigation';
import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import ServiceCard from '@/components/ServiceCard';
import Icon from '@/components/Icon';
import { cards, site } from '@/lib/site';
import { CARD_DETAILS, CARD_TERMS } from '@/lib/cardDetails';

export function generateStaticParams() {
  return Object.keys(CARD_DETAILS).map((kind) => ({ kind }));
}

export async function generateMetadata({ params }) {
  const { kind } = await params;
  const card = cards[kind];
  const detail = CARD_DETAILS[kind];
  if (!card || !detail) return {};
  return { title: `${card.title} | ${site.name}`, description: detail.intro };
}

export default async function CardPage({ params }) {
  const { kind } = await params;
  const card = cards[kind];
  const detail = CARD_DETAILS[kind];
  if (!card || !detail) notFound();

  const others = Object.keys(CARD_DETAILS).filter((k) => k !== kind);

  return (
    <SiteChrome>
      <section className="section card-hero">
        <div className="container card-hero__grid">
          <div>
            <p className="kicker"><span className="kicker__mark"><Icon name="card" sm /></span>{detail.kicker}</p>
            <h1>{card.title}</h1>
            <p className="lead" style={{ marginTop: 'var(--space-4)' }}>{detail.intro}</p>

            <div className="card-hero__meta">
              <div><small>Validity</small><b>{card.validity}</b></div>
              <div><small>Best for</small><b>{card.bestFor}</b></div>
            </div>

            <div className="hm-choice__actions">
              <Link className="btn btn--primary btn--lg" href={detail.applyHref}>
                {detail.applyLabel ?? 'Apply now'}<Icon name="arrow" className="btn__arrow" />
              </Link>
              <Link className="btn btn--secondary btn--lg" href="/contact">Ask a question</Link>
            </div>
          </div>

          <div className="card-hero__visual">
            <ServiceCard kind={kind} />
          </div>
        </div>
      </section>

      <section className="section bg-alt">
        <div className="container">
          <div className="section-intro"><h2 data-reveal>What the card includes</h2></div>
          <div className="hm-choose__features" data-stagger="80">
            {detail.benefits.map(([icon, title, body]) => (
              <div className="hm-feature" data-reveal key={title}>
                <span><Icon name={icon} sm /></span>
                <div><b>{title}</b><p>{body}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container card-split">
          <div>
            <h2>Who it suits</h2>
            <ul className="hm-choice__list" role="list" style={{ marginTop: 'var(--space-5)' }}>
              {detail.suited.map((s) => <li key={s}><Icon name="check" sm />{s}</li>)}
            </ul>
          </div>
          <div>
            <h2>Terms you should know</h2>
            <ol className="card-terms" role="list">
              {CARD_TERMS.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <p className="form-hint" style={{ marginTop: 'var(--space-4)' }}>
              Full terms: <Link href="/legal/terms-and-conditions">Terms &amp; Conditions</Link> and{' '}
              <Link href="/legal/membership-and-service-fees">Membership &amp; Service Fees</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="section bg-alt">
        <div className="container">
          <div className="section-intro"><h2 data-reveal>Compare the other cards</h2></div>
          <div className="card-others">
            {others.map((k) => (
              <Link className="card-other" href={`/cards/${k}`} key={k}>
                <div className="card-other__art"><ServiceCard kind={k} mini bare /></div>
                <div>
                  <b>{cards[k].title}</b>
                  <small>{cards[k].validity} · {cards[k].bestFor}</small>
                </div>
                <Icon name="arrow" sm />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteChrome>
  );
}
