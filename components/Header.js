'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';
import { site } from '@/lib/site';

const PRODUCTS = [
  { icon: 'user', title: 'Personal Service Card', sub: 'For individuals', href: '/cards/personal' },
  { icon: 'building', title: 'Business Service Card', sub: 'For businesses and firms', href: '/cards/business' },
  { icon: 'shield', title: 'Premium Service Card', sub: 'For premium members', href: '/cards/premium' },
];

export default function Header() {
  const [open, setOpen] = useState(null);      // 'products' | 'apply' | null
  const [drawer, setDrawer] = useState(false);
  const [sub, setSub] = useState(null);        // open drawer submenu
  const toggleRef = useRef(null);
  const drawerRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (!e.target.closest('[data-dropdown]')) setOpen(null); };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(null);
      setDrawer(false);
    };
    document.addEventListener('click', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onDown); document.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    if (drawer) drawerRef.current?.querySelector('a, button')?.focus();
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  const closeDrawer = () => { setDrawer(false); toggleRef.current?.focus(); };

  return (
    <>
      <header className="site-header" id="siteHeader">
        <div className="container site-header__inner">
          <Link className="brand" href="/">
            <span className="brand__mark" aria-hidden="true">Z</span>
            <span className="brand__text">
              <span className="brand__name">{site.name}</span>
              <span className="brand__sub">{site.tagline}</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Primary">
            <ul className="main-nav__list" role="list">
              <li className="main-nav__item"><Link className="main-nav__link is-active" href="/" aria-current="page">Home</Link></li>
              <li className="main-nav__item"><Link className="main-nav__link" href="/company">Company</Link></li>
              <li className="main-nav__item" data-dropdown>
                <button
                  className="main-nav__link has-dropdown"
                  aria-expanded={open === 'products'}
                  aria-controls="dd-products"
                  onClick={(e) => { e.stopPropagation(); setOpen(open === 'products' ? null : 'products'); }}
                >
                  Products <Icon name="chev" sm className="main-nav__caret" />
                </button>
                <div className={`dropdown dropdown--products${open === 'products' ? ' is-open' : ''}`} id="dd-products">
                  <div className="dropdown__grid">
                    {PRODUCTS.map((p) => (
                      <Link className="dropdown__item" href={p.href} key={p.title}>
                        <span className="dropdown__icon"><Icon name={p.icon} /></span>
                        <span><b>{p.title}</b><small>{p.sub}</small></span>
                      </Link>
                    ))}
                  </div>
                  <div className="dropdown__foot">
                    <p>Ready to apply? Choose a consultation type.</p>
                    <Link className="link-arrow" href="/apply/personal">Apply now <Icon name="arrow" sm /></Link>
                  </div>
                </div>
              </li>
              <li className="main-nav__item"><Link className="main-nav__link" href="/#emi">EMI Calculator</Link></li>
              <li className="main-nav__item"><Link className="main-nav__link" href="/contact">Contact</Link></li>
              <li className="main-nav__item"><Link className="main-nav__link" href="/support/new">Raise a Request</Link></li>
            </ul>
          </nav>

          <div className="site-header__actions">
            <Link className="btn btn--ghost btn--sm" href="/login">Login</Link>
            <div className="header-apply" data-dropdown>
              <button
                className="btn btn--primary btn--sm"
                aria-expanded={open === 'apply'}
                aria-controls="dd-apply"
                onClick={(e) => { e.stopPropagation(); setOpen(open === 'apply' ? null : 'apply'); }}
              >
                Apply now <Icon name="chev" sm className="main-nav__caret" />
              </button>
              <div className={`dropdown dropdown--apply dropdown--end${open === 'apply' ? ' is-open' : ''}`} id="dd-apply">
                <div className="dropdown__grid">
                  <Link className="dropdown__item" href="/apply/personal">
                    <span className="dropdown__icon"><Icon name="user" /></span>
                    <span><b>Personal Services</b><small>Financial guidance for individuals</small></span>
                  </Link>
                  <Link className="dropdown__item" href="/apply/business">
                    <span className="dropdown__icon"><Icon name="users" /></span>
                    <span><b>Business Services</b><small>Financial guidance for businesses</small></span>
                  </Link>
                </div>
              </div>
            </div>
            <button
              className="nav-toggle"
              ref={toggleRef}
              aria-expanded={drawer}
              aria-controls="siteDrawer"
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <div className={`drawer-backdrop${drawer ? ' is-open' : ''}`} onClick={closeDrawer} />
      <aside
        className={`drawer${drawer ? ' is-open' : ''}`}
        id="siteDrawer"
        ref={drawerRef}
        aria-label="Mobile menu"
        aria-hidden={!drawer}
      >
        <div className="drawer__head">
          <Link className="brand" href="/" onClick={closeDrawer}>
            <span className="brand__mark brand__mark--sm" aria-hidden="true">Z</span>
            <span className="brand__text"><span className="brand__name">{site.name}</span></span>
          </Link>
          <button className="nav-toggle" aria-label="Close menu" onClick={closeDrawer}><Icon name="close" /></button>
        </div>
        <div className="drawer__body">
          <Link className="drawer__link is-active" href="/" onClick={closeDrawer}>Home</Link>
          <Link className="drawer__link" href="/company" onClick={closeDrawer}>Company</Link>
          <div className="drawer-sub" aria-expanded={sub === 'products'}>
            <button className="drawer__link" onClick={() => setSub(sub === 'products' ? null : 'products')}>
              Products <Icon name="chev" sm />
            </button>
            <div className="drawer-sub__list">
              {PRODUCTS.map((p) => (
                <Link href={p.href} key={p.title} onClick={closeDrawer}>{p.title}</Link>
              ))}
            </div>
          </div>
          <Link className="drawer__link" href="/#emi" onClick={closeDrawer}>EMI Calculator</Link>
          <Link className="drawer__link" href="/contact" onClick={closeDrawer}>Contact</Link>
          <Link className="drawer__link" href="/support/new" onClick={closeDrawer}>Raise a Request</Link>
          <Link className="drawer__link" href="/support/track" onClick={closeDrawer}>Track Request</Link>
          <div className="drawer-sub" aria-expanded={sub === 'apply'}>
            <button className="drawer__link" onClick={() => setSub(sub === 'apply' ? null : 'apply')}>
              Apply now <Icon name="chev" sm />
            </button>
            <div className="drawer-sub__list">
              <Link href="/apply/personal" onClick={closeDrawer}>Personal Services</Link>
              <Link href="/apply/business" onClick={closeDrawer}>Business Services</Link>
            </div>
          </div>
        </div>
        <div className="drawer__actions">
          <Link className="btn btn--primary btn--block" href="/apply/personal" onClick={closeDrawer}>Get financial consultation</Link>
          <Link className="btn btn--secondary btn--block" href="/login" onClick={closeDrawer}>Login</Link>
        </div>
        <div className="drawer__contact">
          <a href={site.phoneHref}><Icon name="phone" sm />{site.phone}</a>
          <a href={`mailto:${site.email}`}><Icon name="mail" sm />{site.email}</a>
        </div>
      </aside>
    </>
  );
}
