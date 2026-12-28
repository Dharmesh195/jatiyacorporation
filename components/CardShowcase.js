'use client';
import { useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import ServiceCard from './ServiceCard';
import { cards, site } from '@/lib/site';

const DETAILS = {
  personal: {
    body: `A service card for individuals who want personal financial consultation from ${site.name}.`,
    points: [
      'Access to personal financial consultation',
      'Member ID for your consultation requests',
      'Support from our team during your validity',
    ],
    secondary: ['Apply now', '/apply/personal'],
  },
  business: {
    body: `A service card for business owners and firms using ${site.name} business financial consultation.`,
    points: [
      'Access to business financial consultation',
      'Member ID for your business requests',
      'Support from our team during your validity',
    ],
    secondary: ['Apply now', '/apply/business'],
  },
  premium: {
    body: `The Premium Service Card from ${site.name}, with its own validity and consultation benefits.`,
    points: [
      'Consultation benefits listed on the card page',
      'Member ID and validity shown on your card',
      'Support from our team during your validity',
    ],
    secondary: ['Ask about this card', '/support/new'],
  },
};

const KEYS = ['personal', 'business', 'premium'];

export default function CardShowcase() {
  const [active, setActive] = useState('personal');
  const card = cards[active];
  const detail = DETAILS[active];

  return (
    <section className="section bg-dark hm-cards" id="service-cards" aria-labelledby="cards-title">
      <div className="hm-cards__trace" aria-hidden="true" />
      <div className="container">
        <div className="section-intro section-intro--split">
          <div>
            <p className="kicker"><span className="kicker__mark"><Icon name="card" sm /></span>Membership</p>
            <h2 id="cards-title" data-reveal>Service cards for every kind of member</h2>
          </div>
          <p data-reveal>
            Each card connects you to {site.name} consultation services. Compare them here, then view
            the full details.
          </p>
        </div>

        <div className="hm-showcase">
          <div>
            <div className="hm-showcase__tabs" role="tablist" aria-label="Service cards">
              {KEYS.map((key) => (
                <button
                  className="hm-tab"
                  role="tab"
                  key={key}
                  id={`tab-${key}`}
                  aria-selected={active === key}
                  aria-controls={`panel-${key}`}
                  onClick={() => setActive(key)}
                >
                  {cards[key].title}
                </button>
              ))}
            </div>

            <div className="hm-showcase__panels">
              <div className="hm-panel is-active" role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}>
                <h3>{card.title}</h3>
                <p>{detail.body}</p>
                <div className="hm-panel__meta">
                  <div><small>Validity</small><b>{card.validity}</b></div>
                  <div><small>Best for</small><b>{card.bestFor}</b></div>
                </div>
                <ul className="hm-panel__list" role="list">
                  {detail.points.map((p) => <li key={p}><Icon name="check" sm />{p}</li>)}
                </ul>
                <div className="hm-panel__actions">
                  <Link className="btn btn--light" href={`/cards/${active}`}>View card details<Icon name="arrow" className="btn__arrow" /></Link>
                  <Link className="btn btn--outline-light" href={detail.secondary[1]}>{detail.secondary[0]}</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="hm-showcase__stage">
            <div className="hm-showcase__glow" aria-hidden="true" />
            <div className="hm-showcase__card">
              <ServiceCard kind={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
