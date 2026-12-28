import { NextResponse } from 'next/server';
import { verifyOtp, findOrCreateMember, createSession } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import { clientIp } from '@/lib/clientIp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const normalise = (v) => {
  const raw = String(v ?? '').replace(/[\s-]/g, '');
  const m = raw.match(/^(?:\+?91|0)?(\d{10})$/);
  return m ? m[1] : raw;
};

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  const phone = normalise(body.phone);
  const code = String(body.code ?? '').replace(/\s/g, '');

  const errors = {};
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a 10-digit Indian mobile number.';
  if (!/^\d{6}$/.test(code)) errors.code = 'Enter the 6-digit code.';
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  const limit = rateLimit(`verify:${clientIp(req) ?? 'unknown'}`, { limit: 20, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait before trying again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  try {
    const { ok, reason } = await verifyOtp(phone, code);
    if (!ok) {
      // One message for every failure mode, so nothing is learned from the difference.
      const message = reason === 'locked'
        ? 'Too many wrong attempts. Request a new code.'
        : 'That code is not valid or has expired. Request a new one.';
      return NextResponse.json({ error: message }, { status: 401 });
    }

    const member = await findOrCreateMember(phone);
    await createSession(member.id, {
      userAgent: req.headers.get('user-agent'),
      ip: clientIp(req),
    });

    return NextResponse.json({ ok: true, name: member.name });
  } catch (err) {
    console.error('otp verify failed', err);
    return NextResponse.json({ error: 'Could not sign you in. Please try again.' }, { status: 500 });
  }
}
