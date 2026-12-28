import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';
import { legalNav } from '@/lib/legal';

const QUICK = [
  ['Company', '/company'], ['EMI Calculator', '/#emi'], ['Raise a Request', '/support/new'],
  ['Track Request', '/support/track'], ['Important Updates', '/updates'], ['FAQs', '/faqs'],
  ['Contact', '/contact'],
];
const PRODUCTS = [
  ['Personal Service Card', '/cards/personal'], ['Business Service Card', '/cards/business'],
  ['Premium Service Card', '/cards/premium'], ['Personal Services', '/apply/personal'],
  ['Business Services', '/apply/business'],
];

export default function Footer() {
  return (
    <footer className="site-footer" id="contact" aria-label="Site footer">
      <div className="container">
        <div className="footer-cta">
          <div>
            <h2>Talk through your finances with a {site.name} consultant.</h2>
            <p>
              Choose personal or business consultation and share a few details. Our team reviews them
              and gets back to you.
            </p>
          </div>
          <div className="footer-cta__actions">
            <Link className="btn btn--primary" href="/apply/personal">Personal services</Link>
            <Link className="btn btn--secondary" href="/apply/business">Business services</Link>
            <small>Or call {site.phone}</small>
          </div>
        </div>

        <div className="site-footer__grid">
          <div className="site-footer__about">
            <Link className="brand" href="/">
              <span className="brand__mark" aria-hidden="true">Z</span>
              <span className="brand__text">
                <span className="brand__name">{site.name}</span>
                <span className="brand__sub">{site.tagline}</span>
              </span>
            </Link>
            <p>
              Personal and business financial consultation, with service cards and a simple digital
              application process available across India.
            </p>
            <div className="site-footer__social">
              <a href={site.social.facebook} aria-label="Facebook">
                <svg className="icon icon--sm" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M13 22v-9h3l.5-3.5H13V7.3c0-1 .3-1.7 1.8-1.7H16.6V2.4A24 24 0 0 0 14.3 2.3C12 2.3 10.3 3.7 10.3 6.9V9.5H7.3V13h3v9z" /></svg>
              </a>
              <a href={site.social.instagram} aria-label="Instagram">
                <svg className="icon icon--sm"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" /></svg>
              </a>
              <a href={site.social.linkedin} aria-label="LinkedIn">
                <svg className="icon icon--sm" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05A4.2 4.2 0 0 1 16.6 8.7c4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z" /></svg>
              </a>
              <a href={site.social.youtube} aria-label="YouTube">
                <svg className="icon icon--sm" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M22 12s0-3.3-.4-4.9a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.7 2 12 2 12s0 3.3.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.5.4-4.8.4-4.8zM10 15.2V8.8L15.5 12z" /></svg>
              </a>
            </div>
          </div>

          <div>
            <h2 className="footer-col__title">Quick links</h2>
            <ul role="list">{QUICK.map(([t, h]) => <li key={t}><Link href={h}>{t}</Link></li>)}</ul>
          </div>

          <div>
            <h2 className="footer-col__title">Products</h2>
            <ul role="list">{PRODUCTS.map(([t, h]) => <li key={t}><Link href={h}>{t}</Link></li>)}</ul>
          </div>

          <div>
            <h2 className="footer-col__title">Legal</h2>
            <ul role="list">{legalNav().map((n) => <li key={n.slug}><Link href={`/legal/${n.slug}`}>{n.title}</Link></li>)}</ul>
          </div>

          <div>
            <h2 className="footer-col__title">Contact</h2>
            <div className="site-footer__contact">
              <div><Icon name="phone" sm /><span><small>Phone</small><a href={site.phoneHref}>{site.phone}</a></span></div>
              <div><Icon name="mail" sm /><span><small>Email</small><a href={`mailto:${site.email}`}>{site.email}</a></span></div>
              <div><Icon name="pin" sm /><span><small>Registered office</small><span>{site.address}</span></span></div>
            </div>
          </div>
        </div>

        <div className="site-footer__bar">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <nav aria-label="Footer utilities">
            <Link href="/login">Customer login</Link>
            <Link href="/support/new">Raise a request</Link>
            <Link href="/#top">Back to top</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
