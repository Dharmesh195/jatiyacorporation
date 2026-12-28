'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

// One global observer for every [data-reveal] on the page, so the sections themselves
// stay server components with no client JS of their own.
export default function PageBehaviour() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.getElementById('siteHeader');
    const toTop = document.getElementById('toTop');
    const onScroll = () => {
      header?.classList.toggle('is-stuck', window.scrollY > 8);
      toTop?.classList.toggle('is-visible', window.scrollY > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const reveals = [...document.querySelectorAll('[data-reveal]')];
    document.querySelectorAll('[data-stagger]').forEach((group) => {
      const step = parseInt(group.dataset.stagger, 10) || 80;
      group.querySelectorAll('[data-reveal]').forEach((el, i) => {
        el.style.transitionDelay = `${i * step}ms`;
      });
    });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      document.querySelectorAll('.hm-step').forEach((el) => el.classList.add('is-visible'));
      document.querySelectorAll('[data-count]').forEach((el) => {
        el.textContent = el.dataset.count;
      });
      return;
    }

    const countUp = (el) => {
      const target = parseFloat(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1100, 1);
        el.textContent = String(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
          const counter = en.target.querySelector('[data-count]');
          if (counter) countUp(counter);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
    );
    reveals.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return (
    <a className="to-top" id="toTop" href="#top" aria-label="Back to top">
      <Icon name="up" />
    </a>
  );
}
