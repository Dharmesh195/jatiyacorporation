import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import Accordion from '@/components/Accordion';
import Icon from '@/components/Icon';
import { FAQ_GROUPS, faqJsonLd } from '@/lib/faqs';
import { site } from '@/lib/site';

export const metadata = {
  title: `FAQs | ${site.name}`,
  description: 'Answers about financial consultation, applying, service cards, tracking a request and where we operate.',
};

export default function FaqsPage() {
  return (
    <SiteChrome>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd()) }}
      />

      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="file" sm /></span>Help centre</p>
          <h1>Frequently asked questions</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            Everything people usually ask before and after applying. If your question is not here,
            our team will answer it.
          </p>
          <nav className="faq-jump" aria-label="Jump to a section">
            {FAQ_GROUPS.map((g) => (
              <a className="chip" href={`#${g.id}`} key={g.id}>{g.title}</a>
            ))}
          </nav>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container faq-page">
          <div className="faq-page__body">
            {FAQ_GROUPS.map((g) => (
              <section className="faq-group" id={g.id} key={g.id} aria-labelledby={`${g.id}-title`}>
                <h2 id={`${g.id}-title`}>{g.title}</h2>
                <Accordion items={g.items} idPrefix={g.id} defaultOpen={-1} />
              </section>
            ))}
          </div>

          <aside className="faq-page__aside">
            <div className="hm-faq__aside">
              <h3>Still stuck?</h3>
              <p>Raise a request and you will get a reference number to track it with.</p>
              <Link className="btn btn--primary btn--block" href="/support/new">Raise a request</Link>
              <Link className="btn btn--secondary btn--block" href="/contact">Contact us</Link>
            </div>
            <div className="hm-faq__aside" style={{ marginTop: 'var(--space-5)' }}>
              <h3>Ready to apply?</h3>
              <p>Pick the consultation that matches your requirement.</p>
              <Link className="btn btn--secondary btn--block" href="/apply/personal">Personal</Link>
              <Link className="btn btn--secondary btn--block" href="/apply/business">Business</Link>
            </div>
          </aside>
        </div>
      </section>
    </SiteChrome>
  );
}
