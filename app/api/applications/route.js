import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { validateApplication } from '@/lib/validate';
import { rateLimit } from '@/lib/rateLimit';
import { notifyApplication } from '@/lib/mail';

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

  // Bots fill every field they see; real users never see this one.
  if (body.website) return NextResponse.json({ reference: 'ZC-000000' }, { status: 202 });

  const ip = clientIp(req);
  const limit = rateLimit(`apply:${ip ?? 'unknown'}`);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many applications from this connection. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const { ok, errors, value } = validateApplication(body);
  if (!ok) return NextResponse.json({ errors }, { status: 422 });

  try {
    const { rows } = await query(
      `INSERT INTO applications
         (type, full_name, phone, email, state, city, amount, purpose,
          monthly_income, business_name, gstin, notes, source_ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING reference, created_at`,
      [
        value.type, value.fullName, value.phone, value.email, value.state, value.city,
        value.amount, value.purpose, value.monthlyIncome, value.businessName,
        value.gstin, value.notes, ip,
      ],
    );

    await query(
      `INSERT INTO audit_log (actor, action, subject_type, subject_id, meta)
       VALUES ('public', 'application.created', 'application',
               (SELECT id FROM applications WHERE reference = $1), $2)`,
      [rows[0].reference, { type: value.type, state: value.state }],
    );

    // The application is saved; mail must not be able to fail it.
    await notifyApplication(value, rows[0].reference);

    return NextResponse.json({ reference: rows[0].reference }, { status: 201 });
  } catch (err) {
    console.error('application insert failed', err);
    return NextResponse.json(
      { error: 'We could not save your application. Please try again or call us.' },
      { status: 500 },
    );
  }
}
