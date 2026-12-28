import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';

export default function About() {
  return (
    <section className="section hm-about" id="about" aria-labelledby="about-title">
      <div className="container hm-about__grid">
        <div className="hm-about__media" data-reveal>
          <div className="hm-about__backdrop dot-grid" aria-hidden="true" />
          <div className="hm-about__frame">
            <span>Personal &amp; business</span>
            <strong>Financial consultation</strong>
          </div>
          <div className="hm-about__float float-card">
            <span><Icon name="check" sm /></span>
            <div><b>Clear next steps</b><small>After every consultation</small></div>
          </div>
        </div>

        <div className="hm-about__copy">
          <p className="kicker"><span className="kicker__mark"><Icon name="building" sm /></span>About the company</p>
          <h2 id="about-title" data-reveal>Consultation first, so every decision starts with clarity.</h2>
          <p data-reveal>
            {site.name} provides financial consultation for individuals and businesses across India.
          </p>
          <p data-reveal>
            We start by understanding your requirement, then guide you through the options and the
            steps that follow, with a digital process that keeps things simple from your first
            application.
          </p>

          <div className="hm-about__points" data-stagger="90">
            <div data-reveal><b>Consultation-led</b><p>Guidance based on the details you share.</p></div>
            <div data-reveal><b>Digital process</b><p>Apply and share information online.</p></div>
            <div data-reveal><b>PAN India</b><p>Consultation available across the country.</p></div>
          </div>

          <Link className="btn btn--secondary" href="/contact">
            Contact our team<Icon name="arrow" className="btn__arrow" />
          </Link>
        </div>
      </div>
    </section>
  );
}
