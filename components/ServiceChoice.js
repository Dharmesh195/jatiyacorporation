import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';

const CHOICES = [
  {
    type: 'personal',
    tag: 'For individuals',
    title: 'Personal financial consultation',
    body: 'Guidance on your personal financial requirement, from understanding your options to knowing what to do next.',
    points: [
      'Consultation based on your own goals and situation',
      'Simple online application with clear steps',
      `Support from the ${site.name} team`,
    ],
    cta: 'Apply for personal consultation',
    card: 'Personal Service Card',
    cardHref: '/cards/personal',
    art: (
      <svg viewBox="0 0 320 150" aria-hidden="true">
        <circle cx="160" cy="62" r="26" fill="#0C5644" />
        <path d="M126 122a34 34 0 0 1 68 0z" fill="#0C5644" />
        <circle cx="160" cy="62" r="42" fill="none" stroke="#BFE3D6" strokeWidth="2" strokeDasharray="5 7" />
        <circle cx="160" cy="62" r="60" fill="none" stroke="#D6EDE5" strokeWidth="2" />
        <circle cx="220" cy="62" r="7" fill="#22A77A" />
        <circle cx="100" cy="62" r="5" fill="#147A60" />
      </svg>
    ),
  },
  {
    type: 'business',
    tag: 'For businesses',
    title: 'Business financial consultation',
    body: 'Guidance for business financial requirements, so owners can plan with a clearer view of the options available.',
    points: [
      'Consultation focused on your business needs',
      'Digital application for business owners',
      'A dedicated route for business support',
    ],
    cta: 'Apply for business consultation',
    card: 'Business Service Card',
    cardHref: '/cards/business',
    art: (
      <svg viewBox="0 0 320 150" aria-hidden="true">
        <rect x="96" y="54" width="58" height="68" rx="6" fill="#0C5644" />
        <rect x="162" y="78" width="62" height="44" rx="6" fill="#147A60" />
        <g fill="#EAF6F2">
          <rect x="108" y="66" width="12" height="10" rx="2" /><rect x="128" y="66" width="12" height="10" rx="2" />
          <rect x="108" y="86" width="12" height="10" rx="2" /><rect x="128" y="86" width="12" height="10" rx="2" />
          <rect x="174" y="90" width="12" height="10" rx="2" /><rect x="196" y="90" width="12" height="10" rx="2" />
        </g>
        <path d="M70 122h180" stroke="#BFE3D6" strokeWidth="3" strokeLinecap="round" />
        <circle cx="240" cy="48" r="8" fill="#22A77A" />
        <path d="M214 68l20-18" stroke="#BFE3D6" strokeWidth="2" />
      </svg>
    ),
  },
];

export default function ServiceChoice() {
  return (
    <section className="section hm-services" id="services" aria-labelledby="services-title">
      <div className="container">
        <div className="section-intro section-intro--split">
          <h2 id="services-title" data-reveal>Financial solutions built around you</h2>
          <p data-reveal>
            Choose the consultation that matches your requirement. Both start with a short online
            application and a review by our team.
          </p>
        </div>

        <div className="hm-choices" data-stagger="120">
          {CHOICES.map((c) => (
            <article className="hm-choice" data-reveal key={c.type}>
              <div className="hm-choice__art">{c.art}</div>
              <div className="hm-choice__body">
                <span className="hm-choice__tag">{c.tag}</span>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                <ul className="hm-choice__list" role="list">
                  {c.points.map((p) => <li key={p}><Icon name="check" sm />{p}</li>)}
                </ul>
                <div className="hm-choice__actions">
                  <Link className="btn btn--primary" href={`/apply/${c.type}`}>
                    {c.cta}<Icon name="arrow" className="btn__arrow" />
                  </Link>
                  <Link className="btn btn--secondary" href={c.cardHref}>{c.card}</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
