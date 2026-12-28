'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

// Under the DPDP Act consent must be asked for before non-essential tracking runs, and
// it must be as easy to refuse as to accept. So: no pre-ticked boxes, "Reject" is a
// real button of equal weight, and nothing loads until a choice is made.
const KEY = 'zc_consent';
const VERSION = 1;   // bump to re-ask everyone after a policy change

export function consentGiven() {
  if (typeof document === 'undefined') return false;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    return saved.version === VERSION && saved.analytics === true;
  } catch {
    return false;
  }
}

export default function CookieConsent() {
  const [decided, setDecided] = useState(true);   // assume decided, so nothing flashes

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? JSON.parse(raw) : null;
      setDecided(Boolean(saved) && saved.version === VERSION);
    } catch {
      setDecided(false);
    }
  }, []);

  function record(analytics) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        version: VERSION, analytics, at: new Date().toISOString(),
      }));
    } catch { /* private browsing: treat as refused for this visit */ }
    setDecided(true);
    if (analytics) window.dispatchEvent(new Event('zc:consent-granted'));
  }

  if (decided) return null;

  return (
    <div className="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title">
      <div className="consent__body">
        <h2 id="consent-title">Cookies on this site</h2>
        <p>
          We use essential cookies to keep you signed in and to keep our forms secure.
          We would also like to use analytics cookies to see how the site is used — only
          if you agree. You can change your mind at any time.
        </p>
        <p className="consent__link">
          <Link href="/legal/privacy-policy">Read our Privacy Policy</Link>
        </p>
      </div>
      <div className="consent__actions">
        <button className="btn btn--primary" onClick={() => record(true)}>Accept analytics</button>
        <button className="btn btn--secondary" onClick={() => record(false)}>Reject</button>
      </div>
    </div>
  );
}
