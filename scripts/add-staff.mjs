#!/usr/bin/env node
// Create or update a staff account. There is no self-signup on purpose.
//   npm run staff:add -- --name "Asha Patel" --phone 9876543210 --role admin
//   npm run staff:add -- --phone 9876543210 --deactivate
import './env.mjs';
import pg from 'pg';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const key = a.slice(2);
  const next = process.argv[i + 1];
  if (!next || next.startsWith('--')) args[key] = true;
  else { args[key] = next; i++; }
}

const ROLES = ['admin', 'consultant', 'support'];
const phone = String(args.phone ?? '').replace(/[\s-]/g, '').replace(/^(?:\+?91|0)(?=\d{10}$)/, '');

const fail = (msg) => { console.error(msg); process.exit(1); };

if (!/^[6-9]\d{9}$/.test(phone)) fail('--phone must be a 10-digit Indian mobile number');

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

if (args.deactivate) {
  const { rowCount } = await pool.query('UPDATE staff SET active = false WHERE phone = $1', [phone]);
  console.log(rowCount ? `deactivated ${phone}` : `no staff account for ${phone}`);
  await pool.end();
  process.exit(0);
}

if (!args.name || args.name === true) fail('--name is required');
if (!ROLES.includes(args.role)) fail(`--role must be one of: ${ROLES.join(', ')}`);

const { rows } = await pool.query(
  `INSERT INTO staff (name, phone, email, role)
   VALUES ($1, $2, $3, $4)
   ON CONFLICT (phone) DO UPDATE
     SET name = EXCLUDED.name, role = EXCLUDED.role,
         email = COALESCE(EXCLUDED.email, staff.email), active = true
   RETURNING id, name, phone, role, active`,
  [args.name, phone, args.email === true ? null : (args.email ?? null), args.role],
);

console.log('staff account ready:', rows[0]);
console.log('Sign in at /admin/login — the code is texted, or printed to the server console in development.');
await pool.end();
