import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { query } from './db.js';

export const SESSION_COOKIE = 'zc_session';
const SESSION_DAYS = 30;
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

// A leaked database must not be enough to brute-force a 6-digit code, so codes are
// HMAC'd with a server-side secret rather than plainly hashed.
// Resolved per call, not at import: a missing secret must fail a request, not the build.
function secret() {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET is not set — refusing to issue or check credentials.');
  }
  return 'dev-only-insecure-secret';
}

const digest = (value) => createHmac('sha256', secret()).update(String(value)).digest('hex');

const sameHash = (a, b) => {
  const x = Buffer.from(a, 'utf8');
  const y = Buffer.from(b, 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
};

// ---------------------------------------------------------------------------
// One-time codes
// ---------------------------------------------------------------------------

/** Create a code for this phone, invalidating any earlier unused one. */
export async function createOtp(phone) {
  const code = String(randomInt(100000, 1000000));   // uniform, not Math.random
  await query(
    `UPDATE otp_codes SET consumed_at = now()
      WHERE phone = $1 AND consumed_at IS NULL AND expires_at > now()`,
    [phone],
  );
  await query(
    `INSERT INTO otp_codes (phone, code_hash, expires_at)
     VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
    [phone, digest(code), String(OTP_TTL_MINUTES)],
  );
  return code;
}

/**
 * Check a code. Returns { ok, reason }. An expired, consumed, over-attempted or simply
 * wrong code all return ok:false — the caller shows one message for every case.
 */
export async function verifyOtp(phone, code) {
  const { rows } = await query(
    `SELECT id, code_hash, attempts, consumed_at, expires_at <= now() AS expired
       FROM otp_codes WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`,
    [phone],
  );
  if (rows.length === 0) return { ok: false, reason: 'no-code' };

  const row = rows[0];
  if (row.consumed_at) return { ok: false, reason: 'used' };
  if (row.expired) return { ok: false, reason: 'expired' };
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: 'locked' };

  // Count the attempt before comparing, so a crash cannot grant a free guess.
  await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);

  if (!sameHash(row.code_hash, digest(code))) return { ok: false, reason: 'wrong' };

  await query('UPDATE otp_codes SET consumed_at = now() WHERE id = $1', [row.id]);
  return { ok: true, reason: null };
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

/**
 * Find or create the member for this phone, then adopt any applications and support
 * requests already filed under it. Without this step someone who applied before
 * registering would log in to an empty dashboard.
 */
export async function findOrCreateMember(phone) {
  const existing = await query('SELECT id, name, phone, email FROM members WHERE phone = $1', [phone]);
  let member = existing.rows[0];

  if (!member) {
    // Reuse the name and email from their most recent application, if there is one.
    const prior = await query(
      `SELECT full_name, email FROM applications WHERE phone = $1 ORDER BY created_at DESC LIMIT 1`,
      [phone],
    );
    const created = await query(
      `INSERT INTO members (name, phone, email) VALUES ($1, $2, $3)
       ON CONFLICT (phone) DO UPDATE SET name = members.name
       RETURNING id, name, phone, email`,
      [prior.rows[0]?.full_name ?? 'Member', phone, prior.rows[0]?.email ?? null],
    );
    member = created.rows[0];
  }

  await query('UPDATE applications SET member_id = $1 WHERE phone = $2 AND member_id IS NULL', [member.id, phone]);
  await query('UPDATE support_requests SET member_id = $1 WHERE phone = $2 AND member_id IS NULL', [member.id, phone]);

  return member;
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function createSession(memberId, { userAgent = null, ip = null } = {}) {
  const token = randomBytes(32).toString('base64url');
  await query(
    `INSERT INTO sessions (token_hash, member_id, user_agent, ip, expires_at)
     VALUES ($1, $2, $3, $4, now() + ($5 || ' days')::interval)`,
    [digest(token), memberId, userAgent?.slice(0, 300) ?? null, ip, String(SESSION_DAYS)],
  );

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return token;
}

/** The signed-in member, or null. Every protected page and route calls this first. */
export async function getMember() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const { rows } = await query(
    `SELECT m.id, m.name, m.phone, m.email, m.kyc_status, s.id AS session_id
       FROM sessions s JOIN members m ON m.id = s.member_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [digest(token)],
  );
  if (rows.length === 0) return null;

  // Cheap liveness signal; failure here must not log anyone out.
  query('UPDATE sessions SET last_seen_at = now() WHERE id = $1', [rows[0].session_id]).catch(() => {});
  return rows[0];
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [digest(token)]).catch(() => {});
  jar.delete(SESSION_COOKIE);
}

/** Remove expired sessions and stale codes. Called opportunistically on login. */
export async function pruneExpired() {
  await query('DELETE FROM sessions WHERE expires_at < now()').catch(() => {});
  await query("DELETE FROM otp_codes WHERE created_at < now() - interval '1 day'").catch(() => {});
}
