'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';

export default function StaffLoginForm() {
  const router = useRouter();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const codeRef = useRef(null);

  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  const post = async (url, payload) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return [res, await res.json().catch(() => ({}))];
  };

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMessage(''); setNote('');
    try {
      if (step === 'phone') {
        const [res, data] = await post('/api/admin/auth/request-otp', { phone });
        if (!res.ok) { setMessage(data.error || data.errors?.phone || 'Could not send a code.'); return; }
        setStep('code');
        if (data.note) setNote(data.note);
      } else {
        const [res, data] = await post('/api/admin/auth/verify-otp', { phone, code });
        if (!res.ok) { setMessage(data.error || 'That code is not valid.'); return; }
        router.replace('/admin');
        router.refresh();
      }
    } catch {
      setMessage('Could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1>Staff sign in</h1>
      <p className="form-hint" style={{ marginBottom: 'var(--space-6)' }}>
        {step === 'phone'
          ? 'Enter your registered staff mobile number.'
          : `A code was sent to +91 ${phone} if that number is registered.`}
      </p>

      {step === 'phone' ? (
        <div className="form-row">
          <label htmlFor="sphone">Mobile number</label>
          <input
            id="sphone" type="tel" inputMode="numeric" autoComplete="tel"
            value={phone} onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      ) : (
        <div className="form-row">
          <label htmlFor="scode">6-digit code</label>
          <input
            id="scode" ref={codeRef} type="text" inputMode="numeric" maxLength={6}
            className="otp-input" autoComplete="one-time-code"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          <button type="button" className="link-button" style={{ marginTop: '.5rem' }}
            onClick={() => { setStep('phone'); setCode(''); }}>
            Use a different number
          </button>
        </div>
      )}

      {note && <p className="form-note" role="status">{note}</p>}
      {message && <p className="form-alert" role="alert">{message}</p>}

      <button className="btn btn--primary btn--lg btn--block" type="submit" disabled={busy}
        style={{ marginTop: 'var(--space-6)' }}>
        {busy ? 'Please wait…' : step === 'phone' ? 'Send code' : 'Sign in'}
        <Icon name="arrow" className="btn__arrow" />
      </button>
    </form>
  );
}
