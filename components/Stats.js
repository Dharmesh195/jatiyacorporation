import { site } from '@/lib/site';

const STATS = [
  { value: 2, label: 'Consultation types: personal and business' },
  { value: 3, label: 'Service cards to choose from' },
  { value: 4, label: 'Simple steps from application to guidance' },
];

export default function Stats() {
  return (
    <section className="hm-stats" aria-label={`${site.name} at a glance`}>
      <div className="container hm-stats__inner">
        <p className="hm-stats__statement" data-reveal>
          One team for personal and business financial consultation, with a clear digital route from
          first step to guidance.
        </p>
        <div className="stats hm-stats__grid" data-stagger="100">
          {STATS.map((s) => (
            <div className="stat" data-reveal key={s.label}>
              <div className="stat__value"><span data-count={s.value}>{s.value}</span></div>
              <p className="stat__label">{s.label}</p>
            </div>
          ))}
          <div className="stat" data-reveal>
            <div className="stat__value hm-stats__word">PAN<span className="stat__suffix">India</span></div>
            <p className="stat__label">Consultation available across the country</p>
          </div>
        </div>
      </div>
    </section>
  );
}
