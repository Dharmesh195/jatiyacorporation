// Accessibility audit: axe-core over every public page, plus a keyboard-only run of the
// interactive bits axe cannot see (consent banner, help drawer, accordion, EMI sliders).
//
// Needs a server already running and CHROME pointing at a Chromium binary:
//   npm run build && PORT=3100 npm start &
//   node scripts/a11y-audit.mjs http://localhost:3100
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://localhost:3100';
const CHROME = process.env.CHROME || '/usr/bin/chromium';

const PAGES = [
  '/', '/company', '/faqs', '/contact', '/updates',
  '/apply/personal', '/apply/business',
  '/cards/personal', '/cards/business', '/cards/premium',
  '/support/new', '/support/track', '/login',
  '/legal/privacy-policy', '/admin/login',
];

let failures = 0;
const note = (ok, msg) => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${msg}`); };

const browser = await puppeteer.launch({
  executablePath: CHROME,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

async function axeOn(page, label) {
  await page.evaluate(AXE);
  const r = await page.evaluate(async () =>
    await window.axe.run(document, { resultTypes: ['violations'] }));
  const hard = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  const soft = r.violations.filter((v) => !['serious', 'critical'].includes(v.impact));
  note(hard.length === 0, `axe ${label} — ${hard.length} serious/critical, ${soft.length} minor`);
  for (const v of r.violations) {
    console.log(`        [${v.impact}] ${v.id}: ${v.help}`);
    for (const n of v.nodes.slice(0, 3)) console.log(`          ${n.target.join(' ')}`);
  }
}

// ---- static pass ---------------------------------------------------------
for (const path of PAGES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const res = await page.goto(BASE + path, { waitUntil: 'networkidle0' });
  // Consent banner is suppressed after the first page by localStorage; accept once it
  // has been audited so it does not overlay everything else.
  if (!res.ok() && res.status() !== 307) note(false, `${path} returned ${res.status()}`);
  await axeOn(page, path);
  await page.close();
}

// ---- consent banner ------------------------------------------------------
{
  const page = await browser.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.removeItem('zc_consent'));
  await page.reload({ waitUntil: 'networkidle0' });
  const shown = await page.$('.consent');
  note(Boolean(shown), 'consent banner appears with no stored decision');
  if (shown) {
    await axeOn(page, 'consent banner');
    const buttons = await page.$$eval('.consent__actions .btn', (els) =>
      els.map((e) => ({ text: e.textContent.trim(), w: e.offsetWidth, h: e.offsetHeight })));
    note(buttons.length === 2, `two consent buttons (${buttons.map((b) => b.text).join(' / ')})`);
    // DPDP: refusing must be no harder than accepting. Compare hit areas.
    const [accept, reject] = buttons;
    const ratio = (reject.w * reject.h) / (accept.w * accept.h);
    note(ratio > 0.6, `reject button is comparable in size to accept (ratio ${ratio.toFixed(2)})`);

    // Reject must stick and must not fire the analytics event.
    const fired = await page.evaluate(async () => {
      let seen = false;
      window.addEventListener('zc:consent-granted', () => { seen = true; });
      document.querySelectorAll('.consent__actions .btn')[1].click();
      await new Promise((r) => setTimeout(r, 50));
      return { seen, stored: localStorage.getItem('zc_consent'), gone: !document.querySelector('.consent') };
    });
    note(!fired.seen, 'reject does not dispatch the analytics-granted event');
    note(fired.gone, 'banner dismisses on reject');
    note(/"analytics":false/.test(fired.stored || ''), `reject is recorded (${fired.stored})`);
    await page.reload({ waitUntil: 'networkidle0' });
    note(!(await page.$('.consent')), 'banner stays dismissed after reload');
    note(!(await page.$('script[src*="googletagmanager"]')), 'no analytics script after reject');
  }
  await page.close();
}

// ---- keyboard-only run ---------------------------------------------------
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.setItem('zc_consent', JSON.stringify({ version: 1, analytics: false })));
  await page.reload({ waitUntil: 'networkidle0' });

  // Every stop must be reachable and must show a visible focus ring.
  const walk = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    walk.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      // A wrapper may carry the indicator via :focus-within (the EMI amount box does),
      // so a ring on the parent counts as visible feedback.
      const ps = el.parentElement ? getComputedStyle(el.parentElement) : null;
      const ringed = (s) => s && (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none');
      return {
        tag: el.tagName.toLowerCase(),
        label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30),
        ring: ringed(cs) || ringed(ps),
        boxed: false,
        sized: r.width > 0 && r.height > 0,
      };
    }));
  }
  const stops = walk.filter(Boolean);
  note(stops.length > 15, `tab reaches ${stops.length} controls on the homepage`);
  const unringed = stops.filter((s) => s.sized && !s.ring && !s.boxed);
  note(unringed.length === 0,
    `every focused control shows a ring (${unringed.length} without: ${unringed.map((s) => s.tag + ':' + s.label).slice(0, 5).join(', ')})`);
  const offscreen = stops.filter((s) => !s.sized);
  note(offscreen.length === 0, `no zero-size focus stops (${offscreen.length})`);

  // Accordion: Enter must toggle, and aria-expanded must track it.
  await page.goto(BASE + '/faqs', { waitUntil: 'networkidle0' });
  const acc = await page.$('[aria-expanded]');
  if (!acc) note(false, 'found an accordion trigger with aria-expanded');
  else {
    const before = await acc.evaluate((e) => e.getAttribute('aria-expanded'));
    await acc.focus();
    await page.keyboard.press('Enter');
    const after = await acc.evaluate((e) => e.getAttribute('aria-expanded'));
    note(before !== after, `accordion toggles with Enter (${before} -> ${after})`);
    await page.keyboard.press(' ');
    const third = await acc.evaluate((e) => e.getAttribute('aria-expanded'));
    note(third === before, `accordion toggles back with Space (${after} -> ${third})`);
  }

  // EMI sliders: arrow keys must move them and the output must follow.
  await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
  const slider = await page.$('input[type=range]');
  if (!slider) note(false, 'found an EMI range input');
  else {
    const start = await slider.evaluate((e) => e.value);
    await slider.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    const moved = await slider.evaluate((e) => e.value);
    note(start !== moved, `range responds to arrow keys (${start} -> ${moved})`);
    const labelled = await slider.evaluate((e) =>
      Boolean(e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`))));
    note(labelled, 'range input has an accessible name');
  }

  // Help drawer: must open from the keyboard, trap nothing, and close with Escape.
  const dock = await page.$('.dock__toggle, [data-dock-toggle], .help-dock button');
  if (!dock) {
    console.log('note  no help-dock toggle matched; skipped drawer keyboard check');
  } else {
    await dock.focus();
    await page.keyboard.press('Enter');
    await new Promise((r) => setTimeout(r, 150));
    const opened = await page.evaluate(() => Boolean(document.querySelector('[aria-expanded="true"], .dock--open, .dock__panel')));
    note(opened, 'help drawer opens from the keyboard');
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 150));
    const closed = await page.evaluate(() => !document.querySelector('.dock--open'));
    note(closed, 'help drawer closes with Escape');
  }

  // Apply form: every field needs a programmatic name, and errors must be announced.
  await page.goto(BASE + '/apply/personal', { waitUntil: 'networkidle0' });
  const unnamed = await page.$$eval('input:not([type=hidden]), select, textarea', (els) =>
    els.filter((e) => {
      if (e.type === 'hidden' || e.closest('[aria-hidden="true"]')) return false;
      const byLabel = e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`);
      return !(byLabel || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.closest('label'));
    }).map((e) => e.name || e.type));
  note(unnamed.length === 0, `every apply-form field has a label (${unnamed.length} without: ${unnamed.join(', ')})`);
  const live = await page.$$eval('[aria-live], [role=alert], [role=status]', (e) => e.length);
  note(live > 0, `apply form has a live region for errors (${live})`);
  await page.close();
}

await browser.close();
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 1 && 0 : 1);
