// Phase 6 "done when": prove roles are enforced server-side and that a member session
// can never satisfy a staff check.
//
//   npm start > /tmp/zatiya.log 2>&1 &
//   SERVER_LOG=/tmp/zatiya.log npm run test:admin
//
// Reads OTP codes from the server log, which only works while MSG91 is unconfigured.
//
// Staff OTP requests are capped at 3 per phone per 15 minutes, so this suite is not
// re-runnable back to back. The limiter is in memory: restart the server between runs.
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const LOG = process.env.SERVER_LOG;
if (!LOG) {
  console.error('Set SERVER_LOG to the file the dev server is logging to.');
  process.exit(2);
}

const results = [];
const check = (name, pass, detail = '') => {
  results.push([pass, name]);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const post = (url, body, cookie) => fetch(BASE + url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
  body: JSON.stringify(body),
});

function latestCode(phone) {
  const log = readFileSync(LOG, 'utf8');
  return [...log.matchAll(new RegExp(`OTP for \\+91${phone} is (\\d{6})`, 'g'))].at(-1)?.[1];
}

async function signIn(kind, phone) {
  const prefix = kind === 'staff' ? '/api/admin/auth' : '/api/auth';
  const r = await post(`${prefix}/request-otp`, { phone });
  if (!r.ok) throw new Error(`${kind} request-otp ${r.status}`);
  await new Promise((res) => setTimeout(res, 300));
  const code = latestCode(phone);
  if (!code) return null;
  const v = await post(`${prefix}/verify-otp`, { phone, code });
  if (!v.ok) return null;
  const setCookie = v.headers.getSetCookie()
    .find((c) => c.startsWith(kind === 'staff' ? 'zc_staff=' : 'zc_session='));
  return { cookie: setCookie.split(';')[0], setCookie };
}

const get = (path, cookie) =>
  fetch(BASE + path, { headers: cookie ? { cookie } : {}, redirect: 'manual' });

// --- Signed out ---
for (const path of ['/admin', '/admin/applications', '/admin/requests', '/admin/members',
                    '/admin/updates', '/admin/staff']) {
  const res = await get(path);
  check(`signed out: ${path} redirects to the staff login`,
    res.status === 307 && (res.headers.get('location') || '').includes('/admin/login'),
    `${res.status}`);
}
const exportSignedOut = await get('/api/admin/export');
check('signed out: CSV export is 401', exportSignedOut.status === 401);

// --- A member session must not pass a staff check ---
const MEMBER_PHONE = '9876511111';
await post('/api/applications', {
  type: 'personal', fullName: 'Member Only', phone: MEMBER_PHONE, state: 'Goa', city: 'Panaji',
  amount: 500000, purpose: 'other', consent: true,
});
const member = await signIn('member', MEMBER_PHONE);
check('a member signed in', !!member?.cookie);

const memberOnAdmin = await get('/admin', member.cookie);
check("a member session CANNOT reach /admin", memberOnAdmin.status === 307, `${memberOnAdmin.status}`);
const memberExport = await get('/api/admin/export', member.cookie);
check('a member session CANNOT export', memberExport.status === 401, `${memberExport.status}`);

// Cross-feeding the member token into the staff cookie name must also fail.
const swapped = await get('/admin', `zc_staff=${member.cookie.split('=')[1]}`);
check("a member token in the staff cookie is rejected", swapped.status === 307);

// --- An unregistered phone cannot get a staff code ---
const strangerReq = await post('/api/admin/auth/request-otp', { phone: '9876522222' });
const strangerBody = await strangerReq.json();
check('staff OTP for an unknown number returns the same shape (no user enumeration)',
  strangerReq.status === 200 && strangerBody.ok === true && strangerBody.delivered === false);
await new Promise((r) => setTimeout(r, 200));
check('no staff code is actually issued for an unknown number', !latestCode('9876522222'));

// --- Roles ---
const ROLE_PHONES = { admin: '9876530001', consultant: '9876530002', support: '9876530003' };
const sessions = {};
for (const [role, phone] of Object.entries(ROLE_PHONES)) {
  sessions[role] = await signIn('staff', phone);
  check(`${role} signed in`, !!sessions[role]?.cookie);
}

check('staff cookie is HttpOnly', /HttpOnly/i.test(sessions.admin.setCookie));
check('staff cookie is SameSite=Strict (stricter than a member cookie)',
  /SameSite=Strict/i.test(sessions.admin.setCookie));

// Page-level role gates. A denied section redirects to /admin?denied=...
const expect = {
  admin:      { '/admin/applications': 200, '/admin/requests': 200, '/admin/members': 200, '/admin/updates': 200, '/admin/staff': 200 },
  consultant: { '/admin/applications': 200, '/admin/requests': 200, '/admin/members': 200, '/admin/updates': 307, '/admin/staff': 307 },
  support:    { '/admin/applications': 200, '/admin/requests': 200, '/admin/members': 200, '/admin/updates': 307, '/admin/staff': 307 },
};
for (const [role, paths] of Object.entries(expect)) {
  for (const [path, want] of Object.entries(paths)) {
    const res = await get(path, sessions[role].cookie);
    check(`${role} → ${path} is ${want === 200 ? 'allowed' : 'denied'}`,
      res.status === want, `got ${res.status}`);
  }
}

// Export is role-gated at the API, not just hidden in the UI.
for (const [role, want] of [['admin', 200], ['consultant', 200], ['support', 403]]) {
  const res = await get('/api/admin/export', sessions[role].cookie);
  check(`${role} → CSV export is ${want === 200 ? 'allowed' : 'forbidden'}`,
    res.status === want, `got ${res.status}`);
}

// --- CSV content ---
// Read the raw bytes: response.text() strips a leading BOM per the WHATWG spec, so
// decoding first would hide whether we actually sent one.
const csvBytes = Buffer.from(await (await get('/api/admin/export', sessions.admin.cookie)).arrayBuffer());
check('export starts with a UTF-8 BOM so Excel reads it correctly',
  csvBytes[0] === 0xef && csvBytes[1] === 0xbb && csvBytes[2] === 0xbf);
const csv = csvBytes.toString('utf8');
check('export has the expected header', csv.includes('"Reference","Received","Type"'));
check('export contains the seeded application', csv.includes('Member Only'));

// --- A disabled account loses access immediately ---
const { execSync } = await import('node:child_process');
execSync(`node scripts/add-staff.mjs --phone ${ROLE_PHONES.support} --deactivate`, { stdio: 'pipe' });
const afterDisable = await get('/admin', sessions.support.cookie);
check('a deactivated account loses access on the next request', afterDisable.status === 307,
  `got ${afterDisable.status}`);
execSync(`node scripts/add-staff.mjs --name "Support Person" --phone ${ROLE_PHONES.support} --role support`, { stdio: 'pipe' });

// --- Logout ---
await fetch(BASE + '/api/admin/auth/logout', { method: 'POST', headers: { cookie: sessions.admin.cookie } });
const afterLogout = await get('/admin', sessions.admin.cookie);
check('the staff session is dead after logout', afterLogout.status === 307);

const failed = results.filter(([ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
