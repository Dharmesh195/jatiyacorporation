import Link from 'next/link';
import Accordion from './Accordion';
import { HOMEPAGE_FAQS } from '@/lib/faqs';

export default function Faq() {
  return (
    <section className="section bg-alt hm-faq" id="faqs" aria-labelledby="faq-title">
      <div className="container hm-faq__grid">
        <div>
          <h2 id="faq-title" data-reveal>Questions people ask before applying</h2>
          <div className="hm-faq__aside" style={{ marginTop: 'var(--space-7)' }} data-reveal>
            <h3>Still have a question?</h3>
            <p>Our team can help with your application or a service card.</p>
            <Link className="btn btn--primary btn--block" href="/contact">Contact us</Link>
            <Link className="btn btn--secondary btn--block" href="/faqs">All FAQs</Link>
          </div>
        </div>

        <div className="hm-faq__list">
          <Accordion items={HOMEPAGE_FAQS} idPrefix="home-faq" />
        </div>
      </div>
    </section>
  );
}
