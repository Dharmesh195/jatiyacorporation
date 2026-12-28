import { redirect } from 'next/navigation';
import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import Icon from '@/components/Icon';
import ServiceCard from '@/components/ServiceCard';
import DocumentManager from '@/components/DocumentManager';
import LogoutButton from '@/components/LogoutButton';
import { getMember } from '@/lib/auth';
import { query } from '@/lib/db';
import { STATUS_LABELS } from '@/lib/validate';
import { site } from '@/lib/site';

export const metadata = {
  title: `Your account | ${site.name}`,
  robots: 'noindex, nofollow',
};

export const dynamic = 'force-dynamic';

const fmt = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

// Every query is scoped by member_id. Nothing on this page is fetched by id alone.
async function loadDashboard(memberId) {
  const [applications, requests, cards, documents] = await Promise.all([
    query(
      `SELECT id, reference, type, status, amount, purpose, city, state, created_at
         FROM applications WHERE member_id = $1 ORDER BY created_at DESC`,
      [memberId],
    ),
    query(
      `SELECT reference, category, subject, status, created_at
         FROM support_requests WHERE member_id = $1 ORDER BY created_at DESC`,
      [memberId],
    ),
    query(
      `SELECT kind, card_no, valid_till, status FROM service_cards
        WHERE member_id = $1 AND status = 'active' ORDER BY valid_till DESC`,
      [memberId],
    ),
    query(
      `SELECT id, kind, original_name, size_bytes, created_at, verified_at
         FROM documents WHERE member_id = $1 ORDER BY created_at DESC`,
      [memberId],
    ),
  ]);
  return {
    applications: applications.rows,
    requests: requests.rows,
    cards: cards.rows,
    documents: documents.rows,
  };
}

export default async function AccountPage() {
  const member = await getMember();
  if (!member) redirect('/login?next=/account');

  const { applications, requests, cards, documents } = await loadDashboard(member.id);
  const card = cards[0];

  return (
    <SiteChrome>
      <section className="section apply-head account-head">
        <div className="container">
          <div className="account-head__bar">
            <div>
              <p className="kicker"><span className="kicker__mark"><Icon name="user" sm /></span>Your account</p>
              <h1>{member.name === 'Member' ? 'Welcome' : member.name}</h1>
              <p className="form-hint">+91 {member.phone}{member.email ? ` · ${member.email}` : ''}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container account-grid">
          <div className="account-main">

            <section className="account-block" aria-labelledby="apps-title">
              <div className="account-block__head">
                <h2 id="apps-title">Your applications</h2>
                <Link className="link-arrow" href="/apply/personal">New application <Icon name="arrow" sm /></Link>
              </div>

              {applications.length === 0 ? (
                <p className="account-empty">
                  No applications yet. <Link href="/apply/personal">Apply for a consultation</Link> and it
                  will show up here.
                </p>
              ) : (
                <ul className="account-list" role="list">
                  {applications.map((a) => {
                    const [label, description] = STATUS_LABELS[a.status] ?? [a.status, ''];
                    return (
                      <li key={a.reference}>
                        <article className="account-item">
                          <div className="account-item__top">
                            <b>{a.reference}</b>
                            <span className={`track__badge track__badge--${a.status}`}>{label}</span>
                          </div>
                          <p className="account-item__meta">
                            {a.type === 'business' ? 'Business' : 'Personal'} consultation ·{' '}
                            {inr(a.amount)} · {a.city}, {a.state}
                          </p>
                          <p className="account-item__note">{description}</p>
                          <small>Submitted {fmt(a.created_at)}</small>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="account-block" aria-labelledby="docs-title">
              <div className="account-block__head">
                <h2 id="docs-title">Your documents</h2>
              </div>
              <DocumentManager
                initial={documents}
                applications={applications.map((a) => ({ id: a.id, reference: a.reference }))}
              />
            </section>

            <section className="account-block" aria-labelledby="reqs-title">
              <div className="account-block__head">
                <h2 id="reqs-title">Your requests</h2>
                <Link className="link-arrow" href="/support/new">Raise a request <Icon name="arrow" sm /></Link>
              </div>

              {requests.length === 0 ? (
                <p className="account-empty">
                  No support requests. <Link href="/support/new">Raise one</Link> if you need help.
                </p>
              ) : (
                <ul className="account-list" role="list">
                  {requests.map((r) => {
                    const [label] = STATUS_LABELS[r.status] ?? [r.status];
                    return (
                      <li key={r.reference}>
                        <article className="account-item">
                          <div className="account-item__top">
                            <b>{r.reference}</b>
                            <span className={`track__badge track__badge--${r.status}`}>{label}</span>
                          </div>
                          <p className="account-item__meta">{r.subject}</p>
                          <small>Raised {fmt(r.created_at)}</small>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <aside className="account-aside">
            <div className="account-card-panel">
              <h3>Your service card</h3>
              {card ? (
                <>
                  <ServiceCard kind={card.kind} number={card.card_no} />
                  <dl className="account-card-facts">
                    <div><dt>Member ID</dt><dd>ZC-M{String(member.id).padStart(5, '0')}</dd></div>
                    <div><dt>Valid till</dt><dd>{fmt(card.valid_till)}</dd></div>
                  </dl>
                </>
              ) : (
                <>
                  <p className="account-empty">
                    No active service card. Your member ID still identifies you to our team.
                  </p>
                  <dl className="account-card-facts">
                    <div><dt>Member ID</dt><dd>ZC-M{String(member.id).padStart(5, '0')}</dd></div>
                  </dl>
                  <Link className="btn btn--secondary btn--block" href="/cards/personal">
                    See the service cards
                  </Link>
                </>
              )}
            </div>

            <div className="hm-faq__aside" style={{ marginTop: 'var(--space-5)' }}>
              <h3>Need help?</h3>
              <p>Our team can answer anything about an application or your card.</p>
              <Link className="btn btn--secondary btn--block" href="/support/new">Raise a request</Link>
              <Link className="btn btn--secondary btn--block" href="/contact">Contact us</Link>
            </div>
          </aside>
        </div>
      </section>
    </SiteChrome>
  );
}
