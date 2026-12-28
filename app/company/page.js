import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import About from '@/components/About';
import Bento from '@/components/Bento';
import Process from '@/components/Process';
import Icon from '@/components/Icon';
import { site } from '@/lib/site';

export const metadata = {
  title: `Company | ${site.name}`,
  description: `About ${site.name} — what we do, how we work, and what a consultation with us involves.`,
};

const PRINCIPLES = [
  ['user', 'We start with your requirement',
   'Not with a product. The consultation begins by understanding what you actually need and where you stand.'],
  ['file', 'We keep the process digital',
   'Apply, share details and follow up online, from anywhere in India, without visiting an office.'],
  ['shield', 'We are clear about what we are',
   'A consultancy, not a lender. We tell you what the options are; the financial institution or NBFC decides the outcome.'],
  ['headset', 'We stay reachable',
   'Phone, email or a tracked support request — you always have a way to reach a person.'],
];

export default function CompanyPage() {
  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="building" sm /></span>Company</p>
          <h1>About {site.name}</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            We provide personal and business financial consultation across India, through a digital
            process designed to make the next step clear.
          </p>
        </div>
      </section>

      <About />

      <section className="section bg-mint">
        <div className="container">
          <div className="section-intro">
            <h2 data-reveal>How we work</h2>
          </div>
          <div className="hm-choose__features" data-stagger="80">
            {PRINCIPLES.map(([icon, title, body]) => (
              <div className="hm-feature" data-reveal key={title}>
                <span><Icon name={icon} sm /></span>
                <div><b>{title}</b><p>{body}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Bento />
      <Process />

      <section className="section bg-alt">
        <div className="container company-contact">
          <div>
            <h2>Company details</h2>
            <p style={{ marginTop: 'var(--space-4)' }}>
              Reach us on any of these, or raise a tracked request if you would rather have it in writing.
            </p>
            <div className="hm-choice__actions">
              <Link className="btn btn--primary" href="/contact">
                Contact details<Icon name="arrow" className="btn__arrow" />
              </Link>
              <Link className="btn btn--secondary" href="/support/new">Raise a request</Link>
            </div>
          </div>
          <dl className="company-facts">
            <div><dt>Business</dt><dd>Personal and business financial consultation</dd></div>
            <div><dt>Coverage</dt><dd>PAN India, digital process</dd></div>
            <div><dt>Phone</dt><dd><a href={site.phoneHref}>{site.phone}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${site.email}`}>{site.email}</a></dd></div>
            <div><dt>Registered office</dt><dd>{site.address}</dd></div>
          </dl>
        </div>
      </section>
    </SiteChrome>
  );
}
