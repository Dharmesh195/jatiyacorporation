// Phase 5 "done when": prove one member cannot read another's records.
//
// Needs a running server, so it is not part of `npm test`. Run it with:
//   npm start > /tmp/zatiya.log 2>&1 &
//   SERVER_LOG=/tmp/zatiya.log npm run test:authz
//
// It reads OTP codes from the server log, which only works while MSG91 is unconfigured
// (development). Against a real SMS provider the codes are not logged and this cannot run.
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const LOG = process.env.SERVER_LOG;
if (!LOG) {
  console.error('Set SERVER_LOG to the file the dev server is logging to.');
  process.exit(2);
}

const post = (url, body, cookie) => fetch(BASE + url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
  body: JSON.stringify(body),
});

// The dev OTP transport prints the code to the server log.
function latestCode(phone) {
  const log = readFileSync(LOG, 'utf8');
  const all = [...log.matchAll(new RegExp(`OTP for \\+91${phone} is (\\d{6})`, 'g'))];
  return all.at(-1)?.[1];
}

async function signIn(phone) {
  const r = await post('/api/auth/request-otp', { phone });
  if (!r.ok) throw new Error(`request-otp ${r.status}`);
  await new Promise((r) => setTimeout(r, 300));
  const code = latestCode(phone);
  if (!code) throw new Error(`no OTP logged for ${phone}`);
  const v = await post('/api/auth/verify-otp', { phone, code });
  if (!v.ok) throw new Error(`verify-otp ${v.status} ${await v.text()}`);
  const cookie = v.headers.getSetCookie().find((c) => c.startsWith('zc_session='));
  return { cookie: cookie.split(';')[0], setCookie: cookie };
}

const results = [];
const check = (name, pass, detail = '') => {
  results.push([pass, name, detail]);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

// --- Two members, each with their own application ---
const A = { phone: '9876500001', name: 'Member A' };
const B = { phone: '9876500002', name: 'Member B' };

for (const m of [A, B]) {
  const r = await post('/api/applications', {
    type: 'personal', fullName: m.name, phone: m.phone, state: 'Gujarat', city: 'Rajkot',
    amount: 500000, purpose: 'home', consent: true,
  });
  m.reference = (await r.json()).reference;
}
check('two applications created', A.reference && B.reference, `${A.reference}, ${B.reference}`);

A.session = await signIn(A.phone);
B.session = await signIn(B.phone);
check('both members signed in', !!A.session.cookie && !!B.session.cookie);

// --- Cookie hardening ---
check('session cookie is HttpOnly', /HttpOnly/i.test(A.session.setCookie));
check('session cookie is SameSite=Lax', /SameSite=Lax/i.test(A.session.setCookie));
check('session cookie is scoped to /', /Path=\//i.test(A.session.setCookie));
check('session token is not the phone or member id',
  !A.session.cookie.includes(A.phone) && A.session.cookie.length > 40);

// --- Dashboard isolation ---
const dashA = await (await fetch(BASE + '/account', { headers: { cookie: A.session.cookie } })).text();
const dashB = await (await fetch(BASE + '/account', { headers: { cookie: B.session.cookie } })).text();
check("A's dashboard shows A's application", dashA.includes(A.reference));
check("A's dashboard does NOT show B's application", !dashA.includes(B.reference));
check("B's dashboard shows B's application", dashB.includes(B.reference));
check("B's dashboard does NOT show A's application", !dashB.includes(A.reference));
check("A's dashboard does not leak B's name", !dashA.includes(B.name));

// --- Document isolation: the real test ---
async function upload(session, kind = 'identity') {
  const body = new FormData();
  body.append('file', new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0, 0, 0, 0])], { type: 'application/pdf' }), 'proof.pdf');
  body.append('kind', kind);
  const res = await fetch(BASE + '/api/documents', { method: 'POST', headers: { cookie: session.cookie }, body });
  return [res.status, await res.json().catch(() => ({}))];
}

const [upStatusA, docA] = await upload(A.session);
const [upStatusB, docB] = await upload(B.session);
check('A uploaded a document', upStatusA === 201, `id ${docA.id}`);
check('B uploaded a document', upStatusB === 201, `id ${docB.id}`);

const ownRead = await fetch(`${BASE}/api/documents/${docA.id}`, { headers: { cookie: A.session.cookie } });
check('A can download her own document', ownRead.status === 200,
  `content-type ${ownRead.headers.get('content-type')}`);
check('download is served as an attachment, not inline',
  /attachment/.test(ownRead.headers.get('content-disposition') || ''));
check('download sets nosniff', ownRead.headers.get('x-content-type-options') === 'nosniff');
check('download is not cacheable', /no-store/.test(ownRead.headers.get('cache-control') || ''));

const crossRead = await fetch(`${BASE}/api/documents/${docB.id}`, { headers: { cookie: A.session.cookie } });
check("A CANNOT download B's document", crossRead.status === 404, `got ${crossRead.status}`);

const missingRead = await fetch(`${BASE}/api/documents/999999`, { headers: { cookie: A.session.cookie } });
check("someone else's document and a missing one answer identically",
  crossRead.status === missingRead.status
  && JSON.stringify(await crossRead.json()) === JSON.stringify(await missingRead.json()));

const crossDelete = await fetch(`${BASE}/api/documents/${docB.id}`, {
  method: 'DELETE', headers: { cookie: A.session.cookie },
});
check("A CANNOT delete B's document", crossDelete.status === 404);
const stillThere = await fetch(`${BASE}/api/documents/${docB.id}`, { headers: { cookie: B.session.cookie } });
check("B's document survived A's delete attempt", stillThere.status === 200);

// --- Attaching to someone else's application ---
const appIdB = [...dashB.matchAll(/value="(\d+)">ZC-/g)].at(-1)?.[1];
if (appIdB) {
  const body = new FormData();
  body.append('file', new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0, 0, 0, 0])], { type: 'application/pdf' }), 'x.pdf');
  body.append('kind', 'identity');
  body.append('applicationId', appIdB);
  const res = await fetch(BASE + '/api/documents', { method: 'POST', headers: { cookie: A.session.cookie }, body });
  check("A CANNOT attach a document to B's application", res.status === 422, `got ${res.status}`);
}

// --- Forged and stale sessions ---
const forged = await fetch(BASE + '/account', {
  headers: { cookie: 'zc_session=' + 'a'.repeat(43) }, redirect: 'manual',
});
check('a forged session token is rejected', forged.status === 307);

// --- OTP reuse ---
const usedCode = latestCode(A.phone);
const replay = await post('/api/auth/verify-otp', { phone: A.phone, code: usedCode });
check('a used OTP cannot be replayed', replay.status === 401);

// --- Logout ---
await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { cookie: A.session.cookie } });
const afterLogout = await fetch(BASE + '/account', { headers: { cookie: A.session.cookie }, redirect: 'manual' });
check('the session is dead after logout', afterLogout.status === 307);

const failed = results.filter(([ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
