import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { validateTrackLookup, STATUS_LABELS } from '@/lib/validate';
import { rateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const clientIp = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
  req.headers.get('x-real-ip') ||
  null;

// POST, not GET: the phone number stays out of URLs, browser history and access logs.
export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  // Tighter than the submission limit: this endpoint is the one worth guessing against.
  const limit = rateLimit(`track:${clientIp(req) ?? 'unknown'}`, { limit: 10, windowMs: 10 * 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many lookups. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const { ok, errors, value } = validateTrackLookup(body);
  if (!ok) return NextResponse.json({ errors }, { status: 422 });

  const isApplication = value.reference.startsWith('ZC-');
  const sql = isApplication
    ? `SELECT reference, status, created_at, updated_at, type, city, state
         FROM applications WHERE reference = $1 AND phone = $2`
    : `SELECT reference, status, created_at, created_at AS updated_at, category, subject
         FROM support_requests WHERE reference = $1 AND phone = $2`;

  try {
    const { rows } = await query(sql, [value.reference, value.phone]);

    // One message for "no such reference" and "wrong phone" alike, so neither confirms
    // that a reference exists.
    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'No match for that reference and mobile number. Check both and try again.' },
        { status: 404 },
      );
    }

    const row = rows[0];
    const [label, description] = STATUS_LABELS[row.status] ?? [row.status, ''];

    return NextResponse.json({
      kind: isApplication ? 'application' : 'support_request',
      reference: row.reference,
      status: row.status,
      statusLabel: label,
      statusDescription: description,
      submittedAt: row.created_at,
      updatedAt: row.updated_at,
      detail: isApplication
        ? `${row.type === 'business' ? 'Business' : 'Personal'} consultation · ${row.city}, ${row.state}`
        : `${row.category} · ${row.subject}`,
    });
  } catch (err) {
    console.error('track lookup failed', err);
    return NextResponse.json({ error: 'Lookup failed. Please try again.' }, { status: 500 });
  }
}
