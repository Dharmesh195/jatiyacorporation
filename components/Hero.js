import Link from 'next/link';
import Icon from './Icon';
import ServiceCard from './ServiceCard';
import { site } from '@/lib/site';

export default function Hero() {
  return (
    <section className="hm-hero" aria-labelledby="hero-title">
      <div className="hm-hero__grid-bg" aria-hidden="true" />
      <div className="container hm-hero__inner">
        <div className="hm-hero__copy">
          <p className="kicker hm-load" style={{ '--i': 0 }}>
            <span className="kicker__mark"><Icon name="trend" sm /></span>
            Financial Consultation<span className="kicker__sep" aria-hidden="true" />PAN India
          </p>

          <h1 className="display hm-hero__title hm-load" id="hero-title" style={{ '--i': 1 }}>
            <span className="hm-line">Financial guidance</span>
            <span className="hm-line">designed around</span>
            <span className="hm-line"><span className="hm-hl">your goals.</span></span>
          </h1>

          <p className="lead hm-hero__lead hm-load" style={{ '--i': 2 }}>
            {site.name} offers personal and business financial consultation through a simple digital
            process, so you understand your options and the next steps before you decide.
          </p>

          <div className="hm-hero__actions hm-load" style={{ '--i': 3 }}>
            <Link className="btn btn--primary btn--lg" href="/apply/personal">
              Get financial consultation<Icon name="arrow" className="btn__arrow" />
            </Link>
            <Link className="btn btn--secondary btn--lg" href="#services">Explore services</Link>
          </div>

          <ul className="hm-hero__trust hm-load" style={{ '--i': 4 }} role="list">
            <li><span className="hm-hero__trust-icon"><Icon name="file" sm /></span>Digital process</li>
            <li><span className="hm-hero__trust-icon"><Icon name="headset" sm /></span>Expert consultation</li>
            <li><span className="hm-hero__trust-icon"><Icon name="globe" sm /></span>PAN India service</li>
          </ul>
        </div>

        <div className="hm-hero__visual" aria-hidden="true">
          <div className="hv-panel hm-load" style={{ '--i': 2 }}>
            <div className="hv-panel__dots"><i /></div>
            <div className="hv-panel__head">
              <span className="hv-avatar">Z</span>
              <div>
                <b>Consultation overview</b>
                <small>Personal · Digital application</small>
              </div>
              <span className="hv-pill"><i />In review</span>
            </div>

            <div className="hv-chart">
              <svg viewBox="0 0 420 170" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="hvArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#22A77A" stopOpacity=".45" />
                    <stop offset="1" stopColor="#22A77A" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g className="hv-chart__grid">
                  <line x1="0" y1="42" x2="420" y2="42" />
                  <line x1="0" y1="85" x2="420" y2="85" />
                  <line x1="0" y1="128" x2="420" y2="128" />
                </g>
                <path
                  className="hv-chart__area"
                  d="M0 150 L50 138 L95 144 L150 112 L200 120 L255 84 L305 92 L360 50 L420 28 L420 170 L0 170 Z"
                  fill="url(#hvArea)"
                />
                <path
                  className="hv-chart__line"
                  pathLength="1"
                  d="M0 150 L50 138 L95 144 L150 112 L200 120 L255 84 L305 92 L360 50 L420 28"
                />
              </svg>
              <span className="hv-chart__dot" />
              <div className="hv-chart__axis"><span>Today</span><span>Your goal</span></div>
            </div>

            <div className="hv-metrics">
              <div><small>Consultation</small><b>Personal</b></div>
              <div><small>Process</small><b>Digital</b></div>
              <div><small>Coverage</small><b>PAN India</b></div>
            </div>
          </div>

          <div className="hv-card hm-load" style={{ '--i': 4 }}>
            <ServiceCard kind="personal" mini number="•••• •••• •••• 2048" />
          </div>

          <div className="hv-steps hm-load" style={{ '--i': 5 }}>
            <p className="hv-steps__title">Your next steps</p>
            <ol role="list">
              <li className="is-done"><span />Details submitted</li>
              <li className="is-active"><span />Expert review</li>
              <li><span />Guidance &amp; next steps</li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
