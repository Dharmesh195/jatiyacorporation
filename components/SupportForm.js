'use client';
import { useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { CATEGORY_OPTIONS, validateSupportRequest } from '@/lib/validate';

const EMPTY = {
  name: '', phone: '', email: '', category: '', subject: '', body: '',
  consent: false, website: '',
};

export default function SupportForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _drop, ...rest }) => rest);
  };

  async function onSubmit(e) {
    e.preventDefault();
    const local = validateSupportRequest(form);
    if (!local.ok) {
      setErrors(local.errors);
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    setStatus('sending');
    setErrors({});
    try {
      const res = await fetch('/api/support-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) { setReference(data.reference); setStatus('done'); return; }
      if (res.status === 422 && data.errors) { setErrors(data.errors); setStatus('idle'); return; }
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
        <h2>Request logged</h2>
        <p>
          Your reference number is <b>{reference}</b>. Our team will look into it and get back to you.
          You can check the status any time with this reference and your mobile number.
        </p>
        <div className="hm-choice__actions" style={{ justifyContent: 'center' }}>
          <Link className="btn btn--primary" href="/support/track">
            Track this request<Icon name="arrow" className="btn__arrow" />
          </Link>
          <Link className="btn btn--secondary" href="/">Back to home</Link>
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
      <h2>What do you need help with?</h2>

      <div className="form-grid">
        <div className="form-row">
          <label htmlFor="name">Your name *</label>
          <input type="text" autoComplete="name" {...field('name')} />
          <Err name="name" />
        </div>

        <div className="form-row">
          <label htmlFor="phone">Mobile number *</label>
          <input type="tel" inputMode="numeric" placeholder="10-digit number" autoComplete="tel" {...field('phone')} />
          <Err name="phone" />
        </div>

        <div className="form-row">
          <label htmlFor="email">Email <span className="form-hint">optional, for updates</span></label>
          <input type="email" autoComplete="email" {...field('email')} />
          <Err name="email" />
        </div>

        <div className="form-row">
          <label htmlFor="category">What is this about? *</label>
          <select {...field('category')}>
            <option value="">Select a category</option>
            {CATEGORY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Err name="category" />
        </div>

        <div className="form-row form-row--full">
          <label htmlFor="subject">Subject *</label>
          <input type="text" maxLength={160} placeholder="A one-line summary" {...field('subject')} />
          <Err name="subject" />
        </div>

        <div className="form-row form-row--full">
          <label htmlFor="body">Describe the issue *</label>
          <textarea rows={6} maxLength={4000} {...field('body')} />
          <p className="form-hint">{form.body.length}/4000</p>
          <Err name="body" />
        </div>
      </div>

      <div className="form-hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input type="text" tabIndex={-1} autoComplete="off" {...field('website')} />
      </div>

      <div className="form-consent">
        <label>
          <input type="checkbox" checked={form.consent} onChange={set('consent')} aria-invalid={errors.consent ? 'true' : undefined} />
          <span>I agree that our team may contact me about this request and store these details for that purpose.</span>
        </label>
        <Err name="consent" />
      </div>

      {status === 'error' && <p className="form-alert" role="alert">{message}</p>}

      <button className="btn btn--primary btn--lg" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Submitting…' : 'Submit request'}
        <Icon name="arrow" className="btn__arrow" />
      </button>
    </form>
  );
}
