'use client';
import { useEffect, useState } from 'react';
import Script from 'next/script';
import { consentGiven } from './CookieConsent';

/**
 * Loads analytics only after consent. Nothing here runs — and no third-party connection
 * is opened — until the visitor has actively agreed.
 *
 * Set NEXT_PUBLIC_GA_ID to switch it on. Without it this renders nothing, which is the
 * correct state until the Privacy Policy lists the cookies it sets.
 */
export default function Analytics() {
  const [allowed, setAllowed] = useState(false);
  const id = process.env.NEXT_PUBLIC_GA_ID;

  useEffect(() => {
    setAllowed(consentGiven());
    const onGrant = () => setAllowed(true);
    window.addEventListener('zc:consent-granted', onGrant);
    return () => window.removeEventListener('zc:consent-granted', onGrant);
  }, []);

  if (!id || !allowed) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
          gtag('config', '${id}', { anonymize_ip: true });`}
      </Script>
    </>
  );
}
