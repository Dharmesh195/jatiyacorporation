import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import Icon from '@/components/Icon';
import { site } from '@/lib/site';

export const metadata = {
  title: `Contact | ${site.name}`,
  description: `Phone, email and registered office for ${site.name}, plus how to raise a tracked support request.`,
};

export default function ContactPage() {
  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="headset" sm /></span>Contact</p>
          <h1>Talk to our team</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            Call or email us for a quick question. For anything that needs following up, raise a
            request — you get a reference number and can track it.
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container contact-grid">
          <a className="contact-card" href={site.phoneHref}>
            <span className="contact-card__icon"><Icon name="phone" /></span>
            <b>Call us</b>
            <p>{site.phone}</p>
            <small>Fastest for a quick question</small>
          </a>

          <a className="contact-card" href={`mailto:${site.email}`}>
            <span className="contact-card__icon"><Icon name="mail" /></span>
            <b>Email us</b>
            <p>{site.email}</p>
            <small>Good for details and attachments</small>
          </a>

          <a className="contact-card" href={`https://wa.me/${site.whatsapp}`}>
            <span className="contact-card__icon"><Icon name="chat" /></span>
            <b>WhatsApp</b>
            <p>{site.phone}</p>
            <small>Message us during working hours</small>
          </a>

          <Link className="contact-card contact-card--accent" href="/support/new">
            <span className="contact-card__icon"><Icon name="file" /></span>
            <b>Raise a request</b>
            <p>Get a reference number</p>
            <small>Use this for anything that needs a reply you can track</small>
          </Link>
        </div>
      </section>

      <section className="section bg-alt">
        <div className="container contact-office">
          <div>
            <p className="kicker"><span className="kicker__mark"><Icon name="pin" sm /></span>Registered office</p>
            <h2>Where we are</h2>
            <address>{site.address}</address>
            <p className="form-hint" style={{ marginTop: 'var(--space-4)' }}>
              Our consultation runs digitally, so you do not need to visit the office to apply.
            </p>
          </div>
          <div className="hm-faq__aside">
            <h3>Already applied?</h3>
            <p>Check where your application or request stands.</p>
            <Link className="btn btn--primary btn--block" href="/support/track">Track a request</Link>
            <Link className="btn btn--secondary btn--block" href="/faqs">Read the FAQs</Link>
          </div>
        </div>
      </section>
    </SiteChrome>
  );
}
