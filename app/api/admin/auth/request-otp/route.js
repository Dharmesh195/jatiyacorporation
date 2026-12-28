import { NextResponse } from 'next/server';
import { createStaffOtp } from '@/lib/adminAuth';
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
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  const phone = normalise(body.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ errors: { phone: 'Enter a 10-digit mobile number.' } }, { status: 422 });
  }

  // Tighter than the member limit — this endpoint guards staff access.
  const byPhone = rateLimit(`sotp:phone:${phone}`, { limit: 3, windowMs: 15 * 60 * 1000 });
  const byIp = rateLimit(`sotp:ip:${clientIp(req) ?? 'unknown'}`, { limit: 6, windowMs: 15 * 60 * 1000 });
  if (!byPhone.ok || !byIp.ok) {
    return NextResponse.json({ error: 'Too many attempts. Please wait.' }, {
      status: 429,
      headers: { 'Retry-After': String(Math.max(byPhone.retryAfter, byIp.retryAfter)) },
    });
  }

  try {
    const code = await createStaffOtp(phone);
    // Identical response whether or not the number belongs to staff, so this endpoint
    // cannot be used to discover who works here.
    if (code) {
      const { sent, reason } = await sendOtp(phone, code);
      return NextResponse.json({ ok: true, delivered: sent, note: sent ? null : reason });
    }
    return NextResponse.json({ ok: true, delivered: false, note: null });
  } catch (err) {
    console.error('staff otp request failed', err);
    return NextResponse.json({ error: 'Could not send a code.' }, { status: 500 });
  }
}
