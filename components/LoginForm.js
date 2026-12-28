'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';

export default function LoginForm({ next = '/account' }) {
  const router = useRouter();
  const [step, setStep] = useState('phone');   // phone | code
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  async function post(url, payload) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return [res, await res.json().catch(() => ({}))];
  }

  async function requestCode(e) {
    e?.preventDefault();
    setBusy(true); setErrors({}); setMessage(''); setNote('');
    try {
      const [res, data] = await post('/api/auth/request-otp', { phone });
      if (res.status === 422) { setErrors(data.errors ?? {}); return; }
      if (!res.ok) { setMessage(data.error || 'Could not send a code.'); return; }
      setStep('code');
      setCooldown(30);
      if (data.note) setNote(data.note);
    } catch {
      setMessage('We could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMessage('');
    try {
      const [res, data] = await post('/api/auth/verify-otp', { phone, code });
      if (res.status === 422) { setErrors(data.errors ?? {}); return; }
      if (!res.ok) { setMessage(data.error || 'That code is not valid.'); return; }
      router.replace(next);
      router.refresh();
    } catch {
      setMessage('We could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="apply-form login-form" onSubmit={step === 'phone' ? requestCode : verify} noValidate>
      {step === 'phone' ? (
        <>
          <h2>Sign in with your mobile number</h2>
          <p className="form-hint" style={{ marginBottom: 'var(--space-6)' }}>
            Use the number you applied with. We will text you a 6-digit code.
          </p>
          <div className="form-row">
            <label htmlFor="phone">Mobile number</label>
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="10-digit number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={errors.phone ? 'true' : undefined}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
            />
            {errors.phone && <p className="form-error" id="phone-error">{errors.phone}</p>}
          </div>
        </>
      ) : (
        <>
          <h2>Enter the code</h2>
          <p className="form-hint" style={{ marginBottom: 'var(--space-6)' }}>
            Sent to +91 {phone}.{' '}
            <button type="button" className="link-button" onClick={() => { setStep('phone'); setCode(''); }}>
              Change number
            </button>
          </p>
          <div className="form-row">
            <label htmlFor="code">6-digit code</label>
            <input
              id="code"
              ref={codeRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="otp-input"
              placeholder="······"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              aria-invalid={errors.code ? 'true' : undefined}
              aria-describedby={errors.code ? 'code-error' : undefined}
            />
            {errors.code && <p className="form-error" id="code-error">{errors.code}</p>}
          </div>
          <p className="form-hint">
            {cooldown > 0
              ? `Resend available in ${cooldown}s`
              : <button type="button" className="link-button" onClick={requestCode}>Resend the code</button>}
          </p>
        </>
      )}

      {note && <p className="form-note" role="status">{note}</p>}
      {message && <p className="form-alert" role="alert">{message}</p>}

      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}>
        {busy ? 'Please wait…' : step === 'phone' ? 'Send code' : 'Sign in'}
        <Icon name="arrow" className="btn__arrow" />
      </button>
    </form>
  );
}
