import Link from 'next/link';
import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { REQUEST_STATUSES } from '@/lib/roles';
import { STATUS_LABELS } from '@/lib/validate';

export const dynamic = 'force-dynamic';
const fmt = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });

export default async function RequestsInbox({ searchParams }) {
  await requireStaff('requests');
  const sp = await searchParams;
  const status = REQUEST_STATUSES.includes(sp.status) ? sp.status : null;

  const { rows } = await query(
    `SELECT r.id, r.reference, r.name, r.phone, r.category, r.subject, r.status, r.created_at,
            (SELECT count(*)::int FROM request_messages m WHERE m.request_id = r.id) AS replies
       FROM support_requests r
       ${status ? 'WHERE r.status = $1' : ''}
      ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
               r.created_at DESC
      LIMIT 100`,
    status ? [status] : [],
  );

  return (
    <div className="admin__page">
      <h1>Requests</h1>
      <p className="form-hint">{rows.length} shown, open first</p>

      <nav className="chip-row" style={{ margin: 'var(--space-5) 0' }}>
        <Link className="chip" href="/admin/requests" aria-pressed={!status}>All</Link>
        {REQUEST_STATUSES.map((s) => (
          <Link className="chip" key={s} href={`/admin/requests?status=${s}`} aria-pressed={status === s}>
            {(STATUS_LABELS[s] ?? [s])[0]}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="account-empty">No requests here.</p>
      ) : (
        <table className="admin__table">
          <thead>
            <tr><th>Reference</th><th>From</th><th>Category</th><th>Subject</th>
              <th>Replies</th><th>Status</th><th>Raised</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/requests/${r.id}`}><b>{r.reference}</b></Link></td>
                <td>{r.name}<br /><small>{r.phone}</small></td>
                <td>{r.category}</td>
                <td>{r.subject}</td>
                <td>{r.replies}</td>
                <td><span className={`track__badge track__badge--${r.status}`}>
                  {(STATUS_LABELS[r.status] ?? [r.status])[0]}
                </span></td>
                <td>{fmt(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
