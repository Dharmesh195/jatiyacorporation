'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { calcEmi, money } from '@/lib/emi';

const FIELDS = [
  { key: 'amount', label: 'Financial services amount', prefix: '₹', min: 50000, max: 10000000, step: 10000, scale: ['₹50K', '₹1Cr'] },
  { key: 'rate', label: 'Interest rate (p.a.)', suffix: '%', min: 1, max: 30, step: 0.1, scale: ['1%', '30%'] },
  { key: 'years', label: 'Tenure', suffix: 'yrs', min: 1, max: 30, step: 1, scale: ['1 yr', '30 yrs'] },
];

const clamp = (v, min, max) => Math.min(Math.max(Number.isFinite(v) ? v : min, min), max);

export default function EmiCalculator() {
  const [values, setValues] = useState({ amount: 1000000, rate: 11, years: 5 });
  const { emi, interest, total } = useMemo(
    () => calcEmi(values.amount, values.rate, values.years),
    [values],
  );

  const set = (field, raw) => {
    const n = parseFloat(raw);
    setValues((v) => ({ ...v, [field.key]: Number.isNaN(n) ? field.min : n }));
  };

  return (
    <section className="section section--flush-top hm-emi" id="emi" aria-labelledby="emi-title">
      <div className="container">
        <div className="hm-emi__wrap">
          <div>
            <p className="kicker"><span className="kicker__mark"><Icon name="calc" sm /></span>EMI Calculator</p>
            <h2 id="emi-title">Estimate your monthly EMI before you apply</h2>
            <p style={{ marginTop: 'var(--space-4)' }}>
              Move the sliders to see how financial services amount, interest rate and tenure change
              your monthly payment.
            </p>
            <p className="hm-emi__note">
              Estimates are for planning only. Your actual EMI depends on the lender&rsquo;s terms.
            </p>
          </div>

          <div>
            <form onSubmit={(e) => e.preventDefault()} noValidate>
              {FIELDS.map((f) => {
                const value = values[f.key];
                const fill = ((clamp(value, f.min, f.max) - f.min) / (f.max - f.min)) * 100;
                return (
                  <div className="emi-field" key={f.key}>
                    <div className="emi-field__head">
                      <label htmlFor={`emi-${f.key}`}>{f.label}</label>
                      <span className="emi-input">
                        {f.prefix && <span>{f.prefix}</span>}
                        <input
                          type="number"
                          id={`emi-${f.key}`}
                          value={value}
                          min={f.min}
                          max={f.max}
                          step={f.step}
                          onChange={(e) => set(f, e.target.value)}
                          onBlur={() => setValues((v) => ({ ...v, [f.key]: clamp(v[f.key], f.min, f.max) }))}
                        />
                        {f.suffix && <span>{f.suffix}</span>}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={clamp(value, f.min, f.max)}
                      style={{ '--fill': `${fill}%` }}
                      aria-label={f.label}
                      onChange={(e) => set(f, e.target.value)}
                    />
                    <div className="emi-field__scale"><span>{f.scale[0]}</span><span>{f.scale[1]}</span></div>
                  </div>
                );
              })}
            </form>

            <div className="emi-result" aria-live="polite">
              <div className="emi-result__main">
                <small>Monthly EMI</small>
                <b>{money(emi)}</b>
              </div>
              <div className="emi-result__rows">
                <div><span>Principal</span><b>{money(values.amount)}</b></div>
                <div><span>Total interest</span><b>{money(interest)}</b></div>
                <div><span>Total payment</span><b>{money(total)}</b></div>
              </div>
              <Link className="btn btn--light btn--block" href="/apply/personal">
                Apply with these figures<Icon name="arrow" className="btn__arrow" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
