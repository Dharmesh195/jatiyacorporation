import { NextResponse } from 'next/server';
import { createOtp, pruneExpired } from '@/lib/auth';
import { sendOtp } from '@/lib/sms';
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
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json(
      { errors: { phone: 'Enter a 10-digit Indian mobile number.' } },
      { status: 422 },
    );
  }

  // Two limits: one per phone so a number cannot be spammed with texts by anyone,
  // and one per IP so one machine cannot walk through many numbers.
  const byPhone = rateLimit(`otp:phone:${phone}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  const byIp = rateLimit(`otp:ip:${clientIp(req) ?? 'unknown'}`, { limit: 15, windowMs: 15 * 60 * 1000 });
  if (!byPhone.ok || !byIp.ok) {
    const retryAfter = Math.max(byPhone.retryAfter, byIp.retryAfter);
    return NextResponse.json(
      { error: 'Too many code requests. Please wait before trying again.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  try {
    await pruneExpired();
    const code = await createOtp(phone);
    const { sent, reason } = await sendOtp(phone, code);

    // The response never reveals whether the number is registered.
    return NextResponse.json({ ok: true, delivered: sent, note: sent ? null : reason });
  } catch (err) {
    console.error('otp request failed', err);
    return NextResponse.json({ error: 'Could not send a code. Please try again.' }, { status: 500 });
  }
}
