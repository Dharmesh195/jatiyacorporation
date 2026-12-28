import Link from 'next/link';
import Icon from './Icon';

const STEPS = [
  ['01', 'Choose consultation', 'Pick personal or business consultation based on your requirement.'],
  ['02', 'Submit information', 'Fill in a short online form with your basic and financial details.'],
  ['03', 'Expert review', 'Our team reviews what you have shared to understand your needs.'],
  ['04', 'Receive guidance', 'Get guidance on suitable options and clear next steps.'],
];

export default function Process() {
  return (
    <section className="section hm-process" aria-labelledby="process-title">
      <div className="container">
        <div className="section-intro section-intro--split">
          <h2 id="process-title" data-reveal>From application to guidance in four steps</h2>
          <p data-reveal>A short, clear process. You always know what happens next.</p>
        </div>

        <div className="hm-steps" data-stagger="110">
          {STEPS.map(([no, title, body]) => (
            <article className="hm-step" data-reveal key={no}>
              <div className="hm-step__no">{no}</div>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>

        <div className="hm-process__foot" data-reveal>
          <Link className="btn btn--primary" href="/apply/personal">
            Start with step one<Icon name="arrow" className="btn__arrow" />
          </Link>
          <small>Takes a few minutes online.</small>
        </div>
      </div>
    </section>
  );
}
