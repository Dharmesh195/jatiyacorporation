import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';

export default function Cta() {
  return (
    <section className="section hm-cta" id="choose" aria-labelledby="cta-title">
      <div className="container">
        <h2 id="cta-title" data-reveal>Ready to take the next step towards your financial goals?</h2>
        <p data-reveal>
          Choose the consultation that fits and share a few details. Our team will take it from there.
        </p>
        <div className="hm-cta__actions" data-reveal>
          <Link className="btn btn--light btn--lg" href="/apply/personal">
            Personal consultation<Icon name="arrow" className="btn__arrow" />
          </Link>
          <Link className="btn btn--outline-light btn--lg" href="/apply/business">Business consultation</Link>
        </div>
        <p className="hm-cta__contact">
          <span>Prefer to talk? Call <a href={site.phoneHref}>{site.phone}</a></span>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
        <p className="hm-cta__address">Registered Office: {site.address}</p>
      </div>
    </section>
  );
}
