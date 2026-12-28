import Link from 'next/link';
import Icon from './Icon';
import ServiceCard from './ServiceCard';

export default function Bento() {
  return (
    <section className="section bg-alt hm-why" aria-labelledby="why-title">
      <div className="container">
        <div className="section-intro">
          <h2 id="why-title" data-reveal>What you get when you consult with us</h2>
        </div>

        <div className="hm-bento" data-stagger="80">
          <article className="hm-tile hm-tile--network" data-reveal>
            <div className="hm-tile__copy">
              <span className="hm-tile__icon"><Icon name="building" /></span>
              <h3>Access to financial institution and NBFC opportunities</h3>
              <p>Guidance on options available through financial institutions and NBFCs, based on your profile and requirement.</p>
            </div>
            <svg className="hm-network" viewBox="0 0 300 200" aria-hidden="true">
              <g className="hm-network__lines">
                <line x1="150" y1="100" x2="56" y2="44" /><line x1="150" y1="100" x2="250" y2="38" />
                <line x1="150" y1="100" x2="268" y2="132" /><line x1="150" y1="100" x2="196" y2="178" />
                <line x1="150" y1="100" x2="44" y2="150" /><line x1="56" y1="44" x2="44" y2="150" />
                <line x1="250" y1="38" x2="268" y2="132" />
              </g>
              <g className="hm-network__nodes">
                <circle cx="56" cy="44" r="9" /><circle cx="250" cy="38" r="11" /><circle cx="268" cy="132" r="8" />
                <circle cx="196" cy="178" r="10" /><circle cx="44" cy="150" r="8" />
              </g>
              <circle className="hm-network__hub" cx="150" cy="100" r="26" />
              <text x="150" y="106">Z</text>
            </svg>
          </article>

          <article className="hm-tile hm-tile--personal" data-reveal>
            <span className="hm-tile__icon"><Icon name="user" /></span>
            <h3>Personalised consultation</h3>
            <p>Every consultation starts from your goals, not a one-size-fits-all script.</p>
            <div className="hm-quote" aria-hidden="true">
              <span className="hm-quote__dot" />
              <span className="hm-quote__line" />
              <span className="hm-quote__line hm-quote__line--short" />
            </div>
          </article>

          <article className="hm-tile hm-tile--digital" data-reveal>
            <span className="hm-tile__icon"><Icon name="file" /></span>
            <h3>Digital process</h3>
            <p>Apply, share details and follow up online.</p>
            <div className="hm-progress" aria-hidden="true">
              <span className="hm-progress__bar"><i /></span>
              <span className="hm-progress__labels"><span>Apply</span><span>Review</span><span>Guidance</span></span>
            </div>
          </article>

          <article className="hm-tile hm-tile--member" data-reveal>
            <span className="hm-tile__icon"><Icon name="card" /></span>
            <h3>Membership benefits</h3>
            <p>Service cards for personal and business members.</p>
            <div className="hm-stack" aria-hidden="true">
              <ServiceCard kind="business" mini bare />
              <ServiceCard kind="personal" mini bare />
            </div>
          </article>

          <article className="hm-tile hm-tile--support" data-reveal>
            <span className="hm-tile__icon"><Icon name="headset" /></span>
            <h3>Professional support</h3>
            <p>Reach our team by phone, email or a support request whenever you need help.</p>
            <Link className="link-arrow" href="/support/new">Raise a request<Icon name="arrow" sm /></Link>
          </article>

          <article className="hm-tile hm-tile--guidance" data-reveal>
            <div>
              <span className="hm-tile__icon"><Icon name="trend" /></span>
              <h3>Financial guidance you can act on</h3>
              <p>Clear next steps after every consultation, so you know exactly where you stand.</p>
            </div>
            <Link className="btn btn--light" href="/apply/personal">
              Start your consultation<Icon name="arrow" className="btn__arrow" />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
