'use client';
import { useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { validateTrackLookup } from '@/lib/validate';

const STEPS = {
  application: ['new', 'in_review', 'contacted', 'guidance_sent'],
  support_request: ['open', 'in_progress', 'waiting', 'resolved'],
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function TrackForm() {
  const [form, setForm] = useState({ reference: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    if (errors[name]) setErrors(({ [name]: _drop, ...rest }) => rest);
  };

  async function onSubmit(e) {
    e.preventDefault();
    const local = validateTrackLookup(form);
    if (!local.ok) {
      setErrors(local.errors);
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus('sending');
    setErrors({});
    setResult(null);
    try {
      const res = await fetch('/api/support-requests/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) { setResult(data); setStatus('found'); return; }
      if (res.status === 422 && data.errors) { setErrors(data.errors); setStatus('idle'); return; }
      setMessage(data.error || 'Lookup failed. Please try again.');
      setStatus('error');
    } catch {
      setMessage('We could not reach the server. Check your connection and try again.');
      setStatus('error');
    }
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

  // Terminal statuses sit outside the normal progression, so show them as a plain state.
  const steps = result ? STEPS[result.kind] : [];
  const current = result ? steps.indexOf(result.status) : -1;

  return (
    <div className="track">
      <form className="apply-form track__form" onSubmit={onSubmit} noValidate>
        <h2>Find your request</h2>
        <div className="form-grid">
          <div className="form-row">
            <label htmlFor="reference">Reference number *</label>
            <input
              type="text"
              placeholder="ZC-001234"
              autoComplete="off"
              style={{ textTransform: 'uppercase' }}
              {...field('reference')}
            />
            <Err name="reference" />
          </div>
          <div className="form-row">
            <label htmlFor="phone">Mobile number *</label>
            <input type="tel" inputMode="numeric" placeholder="10-digit number" autoComplete="tel" {...field('phone')} />
            <Err name="phone" />
          </div>
        </div>

        {status === 'error' && <p className="form-alert" role="alert">{message}</p>}

        <button className="btn btn--primary btn--lg" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Checking…' : 'Check status'}
          <Icon name="search" className="btn__arrow" />
        </button>
      </form>

      {status === 'found' && result && (
        <div className="track__result" role="status">
          <div className="track__head">
            <div>
              <small>Reference</small>
              <b>{result.reference}</b>
            </div>
            <span className={`track__badge track__badge--${result.status}`}>{result.statusLabel}</span>
          </div>

          <p className="track__detail">{result.detail}</p>
          <p>{result.statusDescription}</p>

          {current >= 0 && (
            <ol className="track__steps" role="list">
              {steps.map((s, i) => (
                <li key={s} className={i < current ? 'is-done' : i === current ? 'is-active' : ''}>
                  <span />
                </li>
              ))}
            </ol>
          )}

          <div className="track__meta">
            <div><small>Submitted</small><b>{fmtDate(result.submittedAt)}</b></div>
            <div><small>Last updated</small><b>{fmtDate(result.updatedAt)}</b></div>
          </div>

          <p className="form-hint" style={{ marginTop: 'var(--space-5)' }}>
            Something not right? <Link href="/support/new">Raise a request</Link> and quote this reference.
          </p>
        </div>
      )}
    </div>
  );
}
