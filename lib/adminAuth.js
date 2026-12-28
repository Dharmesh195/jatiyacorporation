import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { query } from './db.js';
import { can } from './roles.js';

// Deliberately NOT shared with lib/auth.js. Staff and members are separate trust
// domains: separate cookie, separate table, separate lookup. A member session must
// never be able to satisfy a staff check, and the cheapest guarantee of that is that
// the two code paths never meet.
export const STAFF_COOKIE = 'zc_staff';
const SESSION_HOURS = 12;          // much shorter than a member session
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET is not set — refusing to issue or check credentials.');
  }
  return 'dev-only-insecure-secret';
}

// Namespaced, so a member OTP hash can never match a staff one even for the same code.
const digest = (value) => createHmac('sha256', secret()).update('staff:' + value).digest('hex');

const sameHash = (a, b) => {
  const x = Buffer.from(a, 'utf8');
  const y = Buffer.from(b, 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Create a code only for an active staff phone. Returns null otherwise. */
export async function createStaffOtp(phone) {
  const { rows } = await query(
    'SELECT id FROM staff WHERE phone = $1 AND active = true', [phone],
  );
  if (rows.length === 0) return null;

  const code = String(randomInt(100000, 1000000));
  await query(
    `UPDATE otp_codes SET consumed_at = now()
      WHERE phone = $1 AND consumed_at IS NULL AND expires_at > now()`,
    ['staff:' + phone],
  );
  await query(
    `INSERT INTO otp_codes (phone, code_hash, expires_at)
     VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
    ['staff:' + phone, digest(code), String(OTP_TTL_MINUTES)],
  );
  return code;
}

export async function verifyStaffOtp(phone, code) {
  const { rows } = await query(
    `SELECT id, code_hash, attempts, consumed_at, expires_at <= now() AS expired
       FROM otp_codes WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`,
    ['staff:' + phone],
  );
  if (rows.length === 0) return { ok: false };

  const row = rows[0];
  if (row.consumed_at || row.expired || row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false };

  await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);
  if (!sameHash(row.code_hash, digest(code))) return { ok: false };

  await query('UPDATE otp_codes SET consumed_at = now() WHERE id = $1', [row.id]);

  const staff = await query(
    'SELECT id, name, phone, role FROM staff WHERE phone = $1 AND active = true', [phone],
  );
  if (staff.rows.length === 0) return { ok: false };
  return { ok: true, staff: staff.rows[0] };
}

export async function createStaffSession(staffId, { userAgent = null, ip = null } = {}) {
  const token = randomBytes(32).toString('base64url');
  await query(
    `INSERT INTO staff_sessions (token_hash, staff_id, user_agent, ip, expires_at)
     VALUES ($1, $2, $3, $4, now() + ($5 || ' hours')::interval)`,
    [digest(token), staffId, userAgent?.slice(0, 300) ?? null, ip, String(SESSION_HOURS)],
  );
  await query('UPDATE staff SET last_login_at = now() WHERE id = $1', [staffId]);

  const jar = await cookies();
  jar.set(STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',          // stricter than members: no cross-site admin requests at all
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

/** The signed-in staff member, or null. */
export async function getStaff() {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (!token) return null;

  const { rows } = await query(
    `SELECT s.id, s.name, s.phone, s.role, ss.id AS session_id
       FROM staff_sessions ss JOIN staff s ON s.id = ss.staff_id
      WHERE ss.token_hash = $1 AND ss.expires_at > now() AND s.active = true`,
    [digest(token)],
  );
  if (rows.length === 0) return null;

  query('UPDATE staff_sessions SET last_seen_at = now() WHERE id = $1', [rows[0].session_id])
    .catch(() => {});
  return rows[0];
}

/**
 * Gate for every admin page and action. Redirects to the admin login when signed out,
 * and to the overview when the role lacks the permission.
 */
export async function requireStaff(permission = null) {
  const staff = await getStaff();
  if (!staff) redirect('/admin/login');
  if (permission && !can(staff.role, permission)) redirect('/admin?denied=' + permission);
  return staff;
}

export async function destroyStaffSession() {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (token) await query('DELETE FROM staff_sessions WHERE token_hash = $1', [digest(token)]).catch(() => {});
  jar.delete(STAFF_COOKIE);
}

/** Append to the audit log. Never throws: an audit failure must not block the action. */
export async function audit(staff, action, subjectType, subjectId, meta = {}) {
  await query(
    `INSERT INTO audit_log (actor, action, subject_type, subject_id, meta)
     VALUES ($1, $2, $3, $4, $5)`,
    [`staff:${staff.id}:${staff.role}`, action, subjectType, subjectId, meta],
  ).catch((err) => console.error('audit write failed', err));
}
