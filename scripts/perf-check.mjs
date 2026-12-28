// Measures LCP, CLS and transfer size on a simulated 4G connection, which is what most
// visitors in India will be on. Phase 7 target: LCP under 2.0s.
//
//   npm run build && PORT=3100 npm start &
//   node scripts/perf-check.mjs http://localhost:3100
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://localhost:3100';
const PAGES = ['/', '/apply/personal', '/cards/personal', '/faqs'];
const BUDGET_LCP = 2000;   // ms
const BUDGET_CLS = 0.1;

// "Slow 4G" as Chrome DevTools defines it.
const NETWORK = { offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 };

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

let failures = 0;
for (const path of PAGES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });   // mid-range phone
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', NETWORK);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  let bytes = 0;
  page.on('response', async (r) => {
    const len = Number(r.headers()['content-length'] || 0);
    bytes += len;
  });

  await page.evaluateOnNewDocument(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; })
      .observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto(BASE + path, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1200));   // let a late LCP candidate land
  const m = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return { lcp: window.__lcp, cls: window.__cls, fcp: fcp?.startTime || 0, ttfb: nav.responseStart || 0 };
  });

  const ok = m.lcp > 0 && m.lcp < BUDGET_LCP && m.cls < BUDGET_CLS;
  if (!ok) failures++;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'}  ${path.padEnd(18)} LCP ${Math.round(m.lcp)}ms  FCP ${Math.round(m.fcp)}ms  ` +
    `TTFB ${Math.round(m.ttfb)}ms  CLS ${m.cls.toFixed(3)}  ~${Math.round(bytes / 1024)}KB`);
  await page.close();
}

await browser.close();
console.log(failures === 0
  ? `\nALL PAGES WITHIN BUDGET (LCP < ${BUDGET_LCP}ms, CLS < ${BUDGET_CLS})`
  : `\n${failures} PAGE(S) OVER BUDGET`);
process.exit(failures === 0 ? 0 : 1);
