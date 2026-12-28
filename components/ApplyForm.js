'use client';
import { useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { STATES, PURPOSE_OPTIONS, validateApplication } from '@/lib/validate';
import { money } from '@/lib/emi';

const EMPTY = {
  fullName: '', phone: '', email: '', state: '', city: '', amount: '',
  purpose: '', monthlyIncome: '', businessName: '', gstin: '', notes: '',
  consent: false, website: '',
};

export default function ApplyForm({ type }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const errorCount = Object.keys(errors).length;
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _drop, ...rest }) => rest);
  };

  async function onSubmit(e) {
    e.preventDefault();
    const payload = { ...form, type };

    // Same rules the API enforces, run here only to save a round trip.
    const local = validateApplication(payload);
    if (!local.ok) {
      setErrors(local.errors);
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus('sending');
    setErrors({});
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setReference(data.reference);
        setStatus('done');
        return;
      }
      if (res.status === 422 && data.errors) {
        setErrors(data.errors);
        setStatus('idle');
        return;
      }
      setMessage(data.error || 'Something went wrong. Please try again.');
      setStatus('error');
    } catch {
      setMessage('We could not reach the server. Check your connection and try again.');
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <div className="form-done" role="status">
        <span className="form-done__tick"><Icon name="check" /></span>
        <h2>Application received</h2>
        <p>
          Your reference number is <b>{reference}</b>. Keep it for any follow-up — our team reviews
          your details and contacts you about the next steps.
        </p>
        <div className="hm-choice__actions" style={{ justifyContent: 'center' }}>
          <Link className="btn btn--primary" href="/">Back to home<Icon name="arrow" className="btn__arrow" /></Link>
          <Link className="btn btn--secondary" href="/faqs">Read the FAQs</Link>
        </div>
      </div>
    );
  }

  const field = (name) => ({
    id: name,
    name,
    value: form[name],
    onChange: set(name),
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const Err = ({ name }) =>
    errors[name] ? <p className="form-error" id={`${name}-error`}>{errors[name]}</p> : null;

  return (
    <form className="apply-form" onSubmit={onSubmit} noValidate>
      <h2>Your details</h2>

      <div className="form-grid">
        <div className="form-row">
          <label htmlFor="fullName">Full name *</label>
          <input type="text" autoComplete="name" {...field('fullName')} />
          <Err name="fullName" />
        </div>

        <div className="form-row">
          <label htmlFor="phone">Mobile number *</label>
          <input type="tel" inputMode="numeric" placeholder="10-digit number" autoComplete="tel" {...field('phone')} />
          <Err name="phone" />
        </div>

        <div className="form-row">
          <label htmlFor="email">Email <span className="form-hint">optional</span></label>
          <input type="email" autoComplete="email" {...field('email')} />
          <Err name="email" />
        </div>

        <div className="form-row">
          <label htmlFor="state">State *</label>
          <select {...field('state')}>
            <option value="">Select your state</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <Err name="state" />
        </div>

        <div className="form-row">
          <label htmlFor="city">City *</label>
          <input type="text" autoComplete="address-level2" {...field('city')} />
          <Err name="city" />
        </div>

        {type === 'business' && (
          <>
            <div className="form-row">
              <label htmlFor="businessName">Business or firm name *</label>
              <input type="text" {...field('businessName')} />
              <Err name="businessName" />
            </div>
            <div className="form-row">
              <label htmlFor="gstin">GSTIN <span className="form-hint">optional</span></label>
              <input type="text" maxLength={15} style={{ textTransform: 'uppercase' }} {...field('gstin')} />
              <Err name="gstin" />
            </div>
          </>
        )}

        <div className="form-row">
          <label htmlFor="amount">Amount required *</label>
          <input type="number" min="50000" max="100000000" step="10000" placeholder="500000" {...field('amount')} />
          {form.amount && !errors.amount ? <p className="form-hint">{money(Number(form.amount) || 0)}</p> : null}
          <Err name="amount" />
        </div>

        <div className="form-row">
          <label htmlFor="purpose">What is it for? *</label>
          <select {...field('purpose')}>
            <option value="">Select a purpose</option>
            {PURPOSE_OPTIONS[type].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Err name="purpose" />
        </div>

        <div className="form-row">
          <label htmlFor="monthlyIncome">
            {type === 'business' ? 'Monthly turnover' : 'Monthly income'} <span className="form-hint">optional</span>
          </label>
          <input type="number" min="0" step="1000" {...field('monthlyIncome')} />
          <Err name="monthlyIncome" />
        </div>

        <div className="form-row form-row--full">
          <label htmlFor="notes">Anything else we should know? <span className="form-hint">optional</span></label>
          <textarea rows={4} maxLength={1000} {...field('notes')} />
          <Err name="notes" />
        </div>
      </div>

      {/* Honeypot: hidden from people, irresistible to bots. */}
      <div className="form-hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input type="text" tabIndex={-1} autoComplete="off" {...field('website')} />
      </div>

      <div className="form-consent">
        <label>
          <input type="checkbox" checked={form.consent} onChange={set('consent')} aria-invalid={errors.consent ? 'true' : undefined} />
          <span>
            I agree that {' '}
            <b>Zatiya Corporation</b> may contact me about this enquiry and store these details for
            that purpose. I understand this is a consultation — any approval, rate or amount is decided
            by the financial institution or NBFC.
          </span>
        </label>
        <Err name="consent" />
      </div>

      <div role="alert" aria-live="assertive">
        {status === 'error' ? <p className="form-alert">{message}</p> : null}
        {errorCount > 0 ? (
          <p className="form-alert">
            {errorCount === 1 ? 'One field needs your attention.' : `${errorCount} fields need your attention.`}
          </p>
        ) : null}
      </div>

      <button className="btn btn--primary btn--lg" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Submitting…' : 'Submit application'}
        <Icon name="arrow" className="btn__arrow" />
      </button>
    </form>
  );
}
