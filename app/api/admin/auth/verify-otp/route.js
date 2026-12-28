import { NextResponse } from 'next/server';
import { verifyStaffOtp, createStaffSession, audit } from '@/lib/adminAuth';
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
  const code = String(body.code ?? '').replace(/\s/g, '');
  if (!/^[6-9]\d{9}$/.test(phone) || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'That code is not valid.' }, { status: 401 });
  }

  const limit = rateLimit(`sverify:${clientIp(req) ?? 'unknown'}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json({ error: 'Too many attempts. Please wait.' }, {
      status: 429, headers: { 'Retry-After': String(limit.retryAfter) },
    });
  }

  try {
    const { ok, staff } = await verifyStaffOtp(phone, code);
    if (!ok) return NextResponse.json({ error: 'That code is not valid.' }, { status: 401 });

    await createStaffSession(staff.id, {
      userAgent: req.headers.get('user-agent'),
      ip: clientIp(req),
    });
    await audit(staff, 'staff.login', 'staff', staff.id, { ip: clientIp(req) });

    return NextResponse.json({ ok: true, name: staff.name, role: staff.role });
  } catch (err) {
    console.error('staff verify failed', err);
    return NextResponse.json({ error: 'Could not sign you in.' }, { status: 500 });
  }
}
