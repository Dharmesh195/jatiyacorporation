'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';

export default function HelpDock() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onDown = (e) => { if (!e.target.closest('.help-dock')) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('click', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  const items = [
    ['chat', 'Chat on WhatsApp', site.phone, `https://wa.me/${site.whatsapp}`],
    ['phone', 'Call us', site.phone, site.phoneHref],
    ['mail', 'Email us', site.email, `mailto:${site.email}`],
    ['headset', 'Raise a request', 'Get help from our team', '/support/new'],
    ['search', 'Track a request', 'Check your reference number', '/support/track'],
    ['file', 'FAQs', 'Common questions answered', '/faqs'],
  ];

  return (
    <aside className="help-dock" aria-label="Quick help">
      <div className={`help-panel${open ? ' is-open' : ''}`} id="helpPanel">
        <h2 className="help-panel__title">Need help?</h2>
        <p>Reach our team or find answers.</p>
        <ul role="list">
          {items.map(([icon, title, sub, href]) => (
            <li key={title}>
              <Link href={href}>
                <i><Icon name={icon} sm /></i>
                <span><b>{title}</b><small>{sub}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <a className="help-fab help-fab--wa" href={`https://wa.me/${site.whatsapp}`} aria-label="Chat on WhatsApp">
        <Icon name="chat" />
      </a>
      <button
        className="help-fab"
        aria-expanded={open}
        aria-controls="helpPanel"
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
      >
        <Icon name="headset" /> Help
      </button>
    </aside>
  );
}
