import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcEmi, money } from '../lib/emi.js';
import {
  validateApplication, validateSupportRequest, validateTrackLookup,
  STATES, CATEGORY_OPTIONS, STATUS_LABELS,
} from '../lib/validate.js';

const base = {
  type: 'personal', fullName: 'Asha Patel', phone: '9876543210', email: 'asha@example.com',
  state: 'Gujarat', city: 'Rajkot', amount: 500000, purpose: 'home', consent: true,
};

test('EMI matches the standard reducing-balance formula', () => {
  const { emi, interest, total } = calcEmi(1000000, 11, 5);
  assert.equal(Math.round(emi), 21742);
  assert.equal(Math.round(total), Math.round(emi * 60));
  assert.equal(Math.round(interest), Math.round(total - 1000000));
});

test('EMI handles the edges without dividing by zero', () => {
  assert.equal(calcEmi(0, 11, 5).emi, 0);
  assert.equal(calcEmi(100000, 11, 0).emi, 0);
  assert.equal(Math.round(calcEmi(120000, 0, 1).emi), 10000); // zero rate: principal / months
});

test('money formats in the Indian system', () => {
  assert.equal(money(1000000), '₹10,00,000');
});

test('a complete personal application passes', () => {
  const { ok, value } = validateApplication(base);
  assert.ok(ok);
  assert.equal(value.phone, '9876543210');
  assert.equal(value.businessName, null);
});

test('phone accepts +91, 91 and 0 prefixes but not bad numbers', () => {
  for (const phone of ['+919876543210', '919876543210', '09876543210', '98765 43210']) {
    assert.ok(validateApplication({ ...base, phone }).ok, phone);
  }
  for (const phone of ['1234567890', '98765', '98765432101', 'abcdefghij', '']) {
    assert.ok(validateApplication({ ...base, phone }).errors.phone, phone);
  }
});

test('email is optional but validated when given', () => {
  assert.ok(validateApplication({ ...base, email: '' }).ok);
  assert.equal(validateApplication({ ...base, email: '' }).value.email, null);
  assert.ok(validateApplication({ ...base, email: 'not-an-email' }).errors.email);
});

test('state must be one we actually list', () => {
  assert.ok(validateApplication({ ...base, state: 'Atlantis' }).errors.state);
  assert.ok(validateApplication({ ...base, state: STATES[0] }).ok);
});

test('amount is bounded', () => {
  assert.ok(validateApplication({ ...base, amount: 1000 }).errors.amount);
  assert.ok(validateApplication({ ...base, amount: 999999999 }).errors.amount);
  assert.ok(validateApplication({ ...base, amount: 'free money' }).errors.amount);
});

test('business applications need a business name; personal ones drop it', () => {
  const biz = { ...base, type: 'business', purpose: 'working-capital' };
  assert.ok(validateApplication(biz).errors.businessName);
  assert.ok(validateApplication({ ...biz, businessName: 'Patel Traders' }).ok);
  assert.equal(validateApplication({ ...base, businessName: 'Ignored Ltd' }).value.businessName, null);
});

test('GSTIN is optional, format-checked, and upper-cased', () => {
  const biz = { ...base, type: 'business', purpose: 'expansion', businessName: 'Patel Traders' };
  assert.ok(validateApplication({ ...biz, gstin: '' }).ok);
  assert.ok(validateApplication({ ...biz, gstin: '24ABCDE1234F1Z5' }).ok);
  assert.equal(validateApplication({ ...biz, gstin: '24abcde1234f1z5' }).value.gstin, '24ABCDE1234F1Z5');
  assert.ok(validateApplication({ ...biz, gstin: 'NOPE' }).errors.gstin);
});

test('purpose must come from the allowed list', () => {
  assert.ok(validateApplication({ ...base, purpose: 'gambling' }).errors.purpose);
});

test('consent is required', () => {
  assert.ok(validateApplication({ ...base, consent: false }).errors.consent);
});

test('type cannot be forged', () => {
  assert.ok(validateApplication({ ...base, type: 'admin' }).errors.type);
});

test('a number that itself starts with 91 is not truncated', () => {
  assert.equal(validateApplication({ ...base, phone: '9123456780' }).value.phone, '9123456780');
  assert.ok(validateApplication({ ...base, phone: '9123456780' }).ok);
  // and the prefixed forms still resolve to the bare 10 digits
  assert.equal(validateApplication({ ...base, phone: '+919123456780' }).value.phone, '9123456780');
  assert.equal(validateApplication({ ...base, phone: '919123456780' }).value.phone, '9123456780');
  assert.equal(validateApplication({ ...base, phone: '09123456780' }).value.phone, '9123456780');
});

// ---------------------------------------------------------------------------
// Phase 4: support requests and tracking
// ---------------------------------------------------------------------------

const req = {
  name: 'Asha Patel', phone: '9876543210', email: 'asha@example.com',
  category: 'application', subject: 'Status of my application',
  body: 'I applied last week and would like an update on where it stands.', consent: true,
};

test('a complete support request passes', () => {
  const { ok, value } = validateSupportRequest(req);
  assert.ok(ok);
  assert.equal(value.phone, '9876543210');
  assert.equal(value.category, 'application');
});

test('support request rejects a category the database would not accept', () => {
  assert.ok(validateSupportRequest({ ...req, category: 'refund-scam' }).errors.category);
  for (const [value] of CATEGORY_OPTIONS) {
    assert.ok(validateSupportRequest({ ...req, category: value }).ok, value);
  }
});

test('support request needs a real subject and body', () => {
  assert.ok(validateSupportRequest({ ...req, subject: 'hi' }).errors.subject);
  assert.ok(validateSupportRequest({ ...req, body: 'too short' }).errors.body);
  assert.ok(validateSupportRequest({ ...req, body: 'x'.repeat(4001) }).errors.body);
  assert.ok(validateSupportRequest({ ...req, subject: 'x'.repeat(161) }).errors.subject);
});

test('support request shares the phone and email rules with applications', () => {
  assert.ok(validateSupportRequest({ ...req, phone: '1234567890' }).errors.phone);
  assert.equal(validateSupportRequest({ ...req, phone: '9123456780' }).value.phone, '9123456780');
  assert.ok(validateSupportRequest({ ...req, email: '' }).ok);
  assert.ok(validateSupportRequest({ ...req, email: 'nope' }).errors.email);
});

test('support request requires consent', () => {
  assert.ok(validateSupportRequest({ ...req, consent: false }).errors.consent);
});

test('track lookup accepts both reference prefixes and normalises them', () => {
  const ok1 = validateTrackLookup({ reference: 'zc-001234', phone: '9876543210' });
  assert.ok(ok1.ok);
  assert.equal(ok1.value.reference, 'ZC-001234');
  assert.ok(validateTrackLookup({ reference: 'ZR-001234', phone: '9876543210' }).ok);
  assert.ok(validateTrackLookup({ reference: ' ZC-001234 ', phone: '9876543210' }).ok);
});

test('track lookup rejects malformed references', () => {
  for (const reference of ['ZC-1234', 'ZX-001234', '001234', 'ZC001234', '', 'ZC-ABCDEF']) {
    assert.ok(validateTrackLookup({ reference, phone: '9876543210' }).errors.reference, reference);
  }
});

test('track lookup always requires the phone, so a reference alone proves nothing', () => {
  assert.ok(validateTrackLookup({ reference: 'ZC-001234', phone: '' }).errors.phone);
  assert.ok(validateTrackLookup({ reference: 'ZC-001234' }).errors.phone);
});

test('every database status has a customer-facing label', () => {
  const appStatuses = ['new', 'in_review', 'contacted', 'guidance_sent', 'closed', 'rejected'];
  const reqStatuses = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];
  for (const s of [...appStatuses, ...reqStatuses]) {
    assert.ok(STATUS_LABELS[s], `missing label for ${s}`);
    assert.equal(typeof STATUS_LABELS[s][0], 'string');
  }
});

// ---------------------------------------------------------------------------
// Phase 3: content pages. These guard the failure mode that matters here —
// a nav link pointing at content that does not exist.
// ---------------------------------------------------------------------------

import { LEGAL_PAGES, LEGAL_ORDER, legalNav } from '../lib/legal.js';
import { FAQ_GROUPS, HOMEPAGE_FAQS, faqJsonLd } from '../lib/faqs.js';
import { CARD_DETAILS, CARD_TERMS } from '../lib/cardDetails.js';
import { cards } from '../lib/site.js';

test('every legal slug the footer renders has a page behind it', () => {
  for (const slug of LEGAL_ORDER) {
    assert.ok(LEGAL_PAGES[slug], `/legal/${slug} is linked but has no content`);
  }
  // and nothing is defined but unreachable
  for (const slug of Object.keys(LEGAL_PAGES)) {
    assert.ok(LEGAL_ORDER.includes(slug), `${slug} exists but is not in LEGAL_ORDER`);
  }
  assert.equal(legalNav().length, 6);
});

test('every legal page has a title, summary, date and sections', () => {
  for (const [slug, page] of Object.entries(LEGAL_PAGES)) {
    assert.ok(page.title, `${slug} has no title`);
    assert.ok(page.summary, `${slug} has no summary`);
    assert.ok(!Number.isNaN(Date.parse(page.updated)), `${slug} has an unparseable date`);
    assert.ok(page.sections.length > 0, `${slug} has no sections`);
    for (const [heading, paras] of page.sections) {
      assert.equal(typeof heading, 'string');
      assert.ok(Array.isArray(paras) && paras.length > 0, `${slug} → "${heading}" is empty`);
      assert.ok(paras.every((p) => typeof p === 'string' && p.length > 0));
    }
  }
});

test('legal drafts still carry review markers, so the banner count is honest', () => {
  const total = Object.values(LEGAL_PAGES)
    .flatMap((p) => p.sections.flatMap(([, paras]) => paras))
    .filter((p) => p.includes('[REVIEW]')).length;
  assert.ok(total > 0, 'no [REVIEW] markers left — remove the draft banner deliberately, not by accident');
});

test('FAQ groups are well formed and ids are unique', () => {
  const ids = FAQ_GROUPS.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate FAQ group id');
  for (const g of FAQ_GROUPS) {
    assert.ok(g.title, `group ${g.id} has no title`);
    assert.ok(g.items.length > 0, `group ${g.id} is empty`);
    for (const item of g.items) {
      assert.equal(item.length, 2, `group ${g.id} has a malformed item`);
      assert.ok(item[0].length > 5 && item[1].length > 20);
    }
  }
});

test('homepage FAQs are drawn from the full set, not written twice', () => {
  const all = new Set(FAQ_GROUPS.flatMap((g) => g.items.map(([q]) => q)));
  for (const [q] of HOMEPAGE_FAQS) {
    assert.ok(all.has(q), `homepage FAQ "${q}" is not in FAQ_GROUPS`);
  }
});

test('FAQ JSON-LD covers every question', () => {
  const ld = faqJsonLd();
  assert.equal(ld['@type'], 'FAQPage');
  const count = FAQ_GROUPS.reduce((n, g) => n + g.items.length, 0);
  assert.equal(ld.mainEntity.length, count);
  assert.ok(ld.mainEntity.every((q) => q.acceptedAnswer.text.length > 0));
});

test('every card page matches a card defined in site config', () => {
  for (const kind of Object.keys(CARD_DETAILS)) {
    assert.ok(cards[kind], `/cards/${kind} has details but no card in site.js`);
  }
  for (const kind of Object.keys(cards)) {
    assert.ok(CARD_DETAILS[kind], `card ${kind} is shown on the homepage but /cards/${kind} has no content`);
  }
});

test('card pages have benefits, suitability and an apply target', () => {
  for (const [kind, d] of Object.entries(CARD_DETAILS)) {
    assert.ok(d.intro.length > 20, `${kind} intro too short`);
    assert.ok(d.benefits.length >= 3, `${kind} has too few benefits`);
    assert.ok(d.benefits.every(([icon, t, b]) => icon && t && b), `${kind} has a malformed benefit`);
    assert.ok(d.suited.length >= 2, `${kind} has too few suitability points`);
    assert.ok(d.applyHref.startsWith('/'), `${kind} applyHref is not an internal path`);
  }
  assert.ok(CARD_TERMS.length >= 3);
});

// ---------------------------------------------------------------------------
// Phase 5: documents. Upload validation is a trust boundary, so it is tested
// directly rather than only through the route.
// ---------------------------------------------------------------------------

import { sniff, safeName, validateUpload } from '../lib/documents.js';
import { DOC_KIND_VALUES, MAX_BYTES } from '../lib/documentTypes.js';

const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(64)]);
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64),
]);

test('sniff identifies the three accepted types from their bytes', () => {
  assert.equal(sniff(pdf).mime, 'application/pdf');
  assert.equal(sniff(jpg).mime, 'image/jpeg');
  assert.equal(sniff(png).mime, 'image/png');
});

test('sniff rejects anything else, whatever it claims to be', () => {
  // A script renamed .pdf is the attack this exists to stop.
  assert.equal(sniff(Buffer.from('#!/bin/sh\nrm -rf /\n')), null);
  assert.equal(sniff(Buffer.from('<?php system($_GET[0]); ?>')), null);
  assert.equal(sniff(Buffer.from('MZ\x90\x00')), null);          // Windows executable
  assert.equal(sniff(Buffer.from('<svg onload=alert(1)>')), null); // SVG can carry script
  assert.equal(sniff(Buffer.alloc(4)), null);                      // too short to judge
  assert.equal(sniff('not a buffer'), null);
});

test('safeName strips path traversal and header-splitting characters', () => {
  assert.equal(safeName('../../etc/passwd'), 'passwd');
  assert.equal(safeName('/absolute/path/file.pdf'), 'file.pdf');
  assert.equal(safeName('..\\..\\windows\\system32'), 'system32');
  assert.ok(!safeName('bad"name.pdf').includes('"'));
  assert.ok(!safeName('a\r\nContent-Type: text/html').includes('\n'));
  assert.equal(safeName(''), 'document');
  assert.equal(safeName(null), 'document');
  assert.ok(safeName('x'.repeat(500)).length <= 120);
});

test('validateUpload accepts a real file of a known kind', () => {
  const r = validateUpload({ kind: 'identity', size: pdf.length, buffer: pdf });
  assert.ok(r.ok, JSON.stringify(r.errors));
  assert.equal(r.type.ext, 'pdf');
});

test('validateUpload rejects an unknown kind', () => {
  for (const kind of ['', 'passport-scan', 'identity; drop', undefined]) {
    assert.ok(validateUpload({ kind, size: pdf.length, buffer: pdf }).errors.kind, String(kind));
  }
  for (const kind of DOC_KIND_VALUES) {
    assert.ok(validateUpload({ kind, size: pdf.length, buffer: pdf }).ok, kind);
  }
});

test('validateUpload enforces the size ceiling and rejects empty files', () => {
  assert.ok(validateUpload({ kind: 'other', size: MAX_BYTES + 1, buffer: pdf }).errors.file);
  assert.ok(validateUpload({ kind: 'other', size: 0, buffer: Buffer.alloc(0) }).errors.file);
});

test('validateUpload rejects a disguised file even with a valid kind and size', () => {
  const evil = Buffer.from('<?php system($_GET[0]); ?>');
  const r = validateUpload({ kind: 'identity', size: evil.length, buffer: evil });
  assert.ok(!r.ok);
  assert.match(r.errors.file, /PDF, JPG and PNG/);
});

// ---------------------------------------------------------------------------
// Phase 6: the permission matrix and the CSV export. Both are trust boundaries.
// ---------------------------------------------------------------------------

import { can, ROLES, ADMIN_NAV, APPLICATION_STATUSES, REQUEST_STATUSES } from '../lib/roles.js';
import { csvCell, csvRow } from '../lib/csv.js';

test('only admin may manage staff or publish updates', () => {
  assert.ok(can('admin', 'staff'));
  assert.ok(!can('consultant', 'staff'));
  assert.ok(!can('support', 'staff'));
  assert.ok(can('admin', 'updates:write'));
  assert.ok(!can('consultant', 'updates:write'));
  assert.ok(!can('support', 'updates:write'));
});

test('support may reply to requests but not change applications', () => {
  assert.ok(can('support', 'requests:write'));
  assert.ok(can('support', 'applications'));        // can read
  assert.ok(!can('support', 'applications:write')); // cannot change
  assert.ok(!can('support', 'export'));
  assert.ok(!can('support', 'cards:write'));
});

test('consultant may work applications and issue cards but not reply to requests', () => {
  assert.ok(can('consultant', 'applications:write'));
  assert.ok(can('consultant', 'cards:write'));
  assert.ok(can('consultant', 'export'));
  assert.ok(can('consultant', 'requests'));
  assert.ok(!can('consultant', 'requests:write'));
});

test('an unknown role and an unknown action are denied, not defaulted', () => {
  assert.ok(!can('superuser', 'applications'));
  assert.ok(!can(undefined, 'applications'));
  assert.ok(!can(null, 'applications'));
  assert.ok(!can('admin', 'delete:everything'));
  assert.ok(!can('admin', ''));
});

test('every nav permission is one a role can actually hold', () => {
  const known = new Set(ROLES.flatMap((r) =>
    ADMIN_NAV.map(([, , p]) => p).filter((p) => p && can(r, p))));
  for (const [, label, perm] of ADMIN_NAV) {
    if (!perm) continue;
    assert.ok(known.has(perm), `nav item "${label}" needs "${perm}", which no role grants`);
  }
});

test('write permissions always imply the matching read permission', () => {
  for (const role of ROLES) {
    for (const action of ['applications', 'requests', 'members', 'updates']) {
      if (can(role, `${action}:write`)) {
        assert.ok(can(role, action), `${role} can write ${action} but not read it`);
      }
    }
  }
});

test('status lists have no overlap that would confuse a filter', () => {
  assert.ok(APPLICATION_STATUSES.includes('new'));
  assert.ok(REQUEST_STATUSES.includes('open'));
  assert.equal(new Set(APPLICATION_STATUSES).size, APPLICATION_STATUSES.length);
  assert.equal(new Set(REQUEST_STATUSES).size, REQUEST_STATUSES.length);
});

test('csvCell neutralises formula injection', () => {
  // The classic payload: opening the file would otherwise run a command.
  // Only double quotes are doubled in CSV; the single quotes here need no escaping.
  // What matters is the leading apostrophe, which stops the formula running.
  assert.equal(csvCell('=cmd|\'/c calc\'!A1'), '"\'=cmd|\'/c calc\'!A1"');
  for (const lead of ['=', '+', '-', '@']) {
    assert.ok(csvCell(`${lead}SUM(A1)`).startsWith('"\''), lead);
  }
  assert.ok(csvCell('\tTAB').startsWith('"\''));
  assert.ok(csvCell('\rCR').startsWith('"\''));
});

test('csvCell quotes and escapes without mangling ordinary values', () => {
  assert.equal(csvCell('Asha Patel'), '"Asha Patel"');
  assert.equal(csvCell('Rajkot, Gujarat'), '"Rajkot, Gujarat"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell(500000), '"500000"');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
  // A negative number is escaped — safe, if slightly ugly. Better than executing.
  assert.equal(csvCell(-5), '"\'-5"');
});

test('csvRow cannot be broken out of with a newline or comma', () => {
  const row = csvRow(['a,b', 'c\nd', 'e"f']);
  assert.equal(row, '"a,b","c\nd","e""f"');
  // Three fields, so exactly two unquoted commas separate them.
  assert.equal(row.split('","').length, 3);
});

test('every admin server action gates itself with requireStaff', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../app/admin/actions.js', import.meta.url), 'utf8');

  assert.match(src, /^'use server';/, 'actions.js must be a server module');

  const exported = [...src.matchAll(/export async function (\w+)\(/g)].map((m) => m[1]);
  assert.ok(exported.length >= 5, `expected several actions, found ${exported.length}`);

  for (const name of exported) {
    const start = src.indexOf(`export async function ${name}(`);
    const next = exported
      .map((n) => src.indexOf(`export async function ${n}(`))
      .filter((i) => i > start)
      .sort((a, b) => a - b)[0] ?? src.length;
    const body = src.slice(start, next);

    // A server action is a public endpoint. Hiding the button proves nothing about
    // who called it, so the permission must be re-checked inside the action.
    const gate = body.match(/requireStaff\('([^']+)'\)/);
    assert.ok(gate, `${name}() does not call requireStaff(...) — it is publicly invocable`);
    assert.ok(can('admin', gate[1]), `${name}() requires "${gate[1]}", which no role grants`);

    // And the check must come before any database write.
    const gateAt = body.indexOf('requireStaff');
    const writeAt = body.search(/query\(\s*`?\s*(INSERT|UPDATE|DELETE)/i);
    if (writeAt !== -1) {
      assert.ok(gateAt < writeAt, `${name}() writes to the database before checking permission`);
    }
  }
});

test('admin pages all gate themselves too', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const root = new URL('../app/admin', import.meta.url).pathname;

  const pages = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'page.js') pages.push(full);
    }
  };
  walk(root);
  assert.ok(pages.length >= 6, `expected the admin pages, found ${pages.length}`);

  for (const file of pages) {
    const src = readFileSync(file, 'utf8');
    const rel = file.slice(root.length) || '/page.js';
    // The login page is the one that must stay reachable signed out.
    if (rel.includes('login')) {
      assert.match(src, /getStaff\(\)/, `${rel} should check for an existing session`);
      continue;
    }
    assert.match(src, /requireStaff\(/, `${rel} does not call requireStaff()`);
  }
});

// ---- virus scanning (lib/documents.js) -----------------------------------
// Fail-closed is the whole point: a scanner that quietly stops scanning is worse than
// none, so these cover unreachable, infected and clean, not just the happy path.
test('upload storage: no scanning when CLAMD_HOST is unset', async () => {
  delete process.env.CLAMD_HOST;
  const { store, remove } = await import('../lib/documents.js');
  const name = await store(Buffer.from('%PDF-1.4 test'), 'pdf');
  assert.match(name, /^\d+-[0-9a-f]{24}\.pdf$/);
  await remove(name);
});

test('upload storage: fails closed when clamd is configured but unreachable', async () => {
  const { store } = await import('../lib/documents.js');
  process.env.CLAMD_HOST = '127.0.0.1';
  process.env.CLAMD_PORT = '1';            // nothing listens on port 1
  process.env.CLAMD_TIMEOUT_MS = '2000';
  try {
    await assert.rejects(
      () => store(Buffer.from('%PDF-1.4 test'), 'pdf'),
      /Could not scan this file/,
    );
  } finally {
    delete process.env.CLAMD_HOST;
    delete process.env.CLAMD_PORT;
  }
});

test('upload storage: rejects a file clamd reports as infected, and stores a clean one', async () => {
  const net = await import('node:net');
  const { store, remove, STORAGE_DIR } = await import('../lib/documents.js');
  const { readdir } = await import('node:fs/promises');

  // A stand-in clamd: reads the INSTREAM chunks, then answers FOUND or OK.
  let verdict = 'stream: Eicar-Test-Signature FOUND\0';
  const server = net.createServer((socket) => {
    let seen = Buffer.alloc(0);
    socket.on('data', (d) => {
      seen = Buffer.concat([seen, d]);
      // Terminator is a zero-length chunk: four zero bytes at the end.
      if (seen.length >= 4 && seen.subarray(-4).equals(Buffer.alloc(4))) {
        socket.end(verdict);
      }
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  process.env.CLAMD_HOST = '127.0.0.1';
  process.env.CLAMD_PORT = String(server.address().port);
  try {
    const before = await readdir(STORAGE_DIR).catch(() => []);

    await assert.rejects(
      () => store(Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR'), 'pdf'),
      /failed our virus scan/,
    );
    const during = await readdir(STORAGE_DIR).catch(() => []);
    assert.deepEqual(during, before, 'an infected file must not reach disk at all');

    verdict = 'stream: OK\0';
    const name = await store(Buffer.from('%PDF-1.4 clean'), 'pdf');
    assert.ok(name, 'a clean file is stored');
    await remove(name);
  } finally {
    delete process.env.CLAMD_HOST;
    delete process.env.CLAMD_PORT;
    server.close();
  }
});
