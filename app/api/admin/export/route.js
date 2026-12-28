import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getStaff, audit } from '@/lib/adminAuth';
import { can, APPLICATION_STATUSES } from '@/lib/roles';
import { csvCell } from '@/lib/csv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const staff = await getStaff();
  if (!staff) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  if (!can(staff.role, 'export')) {
    return NextResponse.json({ error: 'Your role cannot export.' }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const status = APPLICATION_STATUSES.includes(sp.get('status')) ? sp.get('status') : null;
  const from = sp.get('from');
  const to = sp.get('to');
  const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

  const where = [];
  const params = [];
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  if (isDate(from)) { params.push(from); where.push(`created_at >= $${params.length}::date`); }
  if (isDate(to)) { params.push(to); where.push(`created_at < ($${params.length}::date + 1)`); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    const { rows } = await query(
      `SELECT reference, created_at, type, status, full_name, phone, email,
              city, state, amount, purpose, monthly_income, business_name, gstin
         FROM applications ${clause}
        ORDER BY created_at DESC
        LIMIT 20000`,
      params,
    );

    const header = [
      'Reference', 'Received', 'Type', 'Status', 'Name', 'Phone', 'Email',
      'City', 'State', 'Amount', 'Purpose', 'Monthly income', 'Business', 'GSTIN',
    ];
    const lines = [header.map(csvCell).join(',')];
    for (const r of rows) {
      lines.push([
        r.reference, r.created_at.toISOString(), r.type, r.status, r.full_name,
        r.phone, r.email, r.city, r.state, r.amount, r.purpose,
        r.monthly_income, r.business_name, r.gstin,
      ].map(csvCell).join(','));
    }

    await audit(staff, 'applications.exported', 'application', null,
      { rows: rows.length, status, from, to });

    const stamp = new Date().toISOString().slice(0, 10);
    // BOM so Excel reads the rupee sign and Indian names as UTF-8.
    return new NextResponse('\uFEFF' + lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="applications-${stamp}.csv"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error('export failed', err);
    return NextResponse.json({ error: 'Export failed.' }, { status: 500 });
  }
}
