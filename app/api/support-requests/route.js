import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { validateSupportRequest } from '@/lib/validate';
import { rateLimit } from '@/lib/rateLimit';
import { notifySupportRequest } from '@/lib/mail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const clientIp = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
  req.headers.get('x-real-ip') ||
  null;

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  if (body.website) return NextResponse.json({ reference: 'ZR-000000' }, { status: 202 });

  const limit = rateLimit(`support:${clientIp(req) ?? 'unknown'}`);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many requests from this connection. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const { ok, errors, value } = validateSupportRequest(body);
  if (!ok) return NextResponse.json({ errors }, { status: 422 });

  let reference;
  try {
    const { rows } = await query(
      `INSERT INTO support_requests (name, phone, email, category, subject, body)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING reference`,
      [value.name, value.phone, value.email, value.category, value.subject, value.body],
    );
    reference = rows[0].reference;
  } catch (err) {
    console.error('support request insert failed', err);
    return NextResponse.json(
      { error: 'We could not save your request. Please try again or call us.' },
      { status: 500 },
    );
  }

  // The request is saved; mail must not be able to fail it.
  await notifySupportRequest(value, reference);

  return NextResponse.json({ reference }, { status: 201 });
}
