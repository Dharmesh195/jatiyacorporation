import Link from 'next/link';
import Icon from './Icon';

const FEATURES = [
  ['file', 'Digital process', 'Start your application online, from wherever you are.'],
  ['headset', 'Expert consultation', 'Speak with our consultation team about your requirement.'],
  ['chat', 'Easy communication', 'Reach us by phone, email or a support request when you have a question.'],
  ['clock', 'Clear process', 'Four defined steps, so you always know what happens next.'],
];

export default function Features() {
  return (
    <section className="section bg-mint hm-choose" aria-labelledby="choose-title">
      <div className="container hm-choose__inner">
        <div>
          <h2 id="choose-title" data-reveal>Built to make financial guidance straightforward.</h2>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }} data-reveal>
            How we work with every customer, whether you are applying for yourself or for your business.
          </p>
          <Link className="btn btn--primary btn--lg" style={{ marginTop: 'var(--space-7)' }} href="/contact">
            Talk to our team<Icon name="arrow" className="btn__arrow" />
          </Link>
        </div>
        <div className="hm-choose__features" data-stagger="80">
          {FEATURES.map(([icon, title, body]) => (
            <div className="hm-feature" data-reveal key={title}>
              <span><Icon name={icon} sm /></span>
              <div><b>{title}</b><p>{body}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
