import Link from 'next/link';
import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { can, ROLE_LABEL } from '@/lib/roles';
import { STATUS_LABELS } from '@/lib/validate';

export const dynamic = 'force-dynamic';

const fmt = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default async function AdminHome({ searchParams }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;

  const [apps, reqs, members, recent, mail] = await Promise.all([
    query(`SELECT status, count(*)::int AS n FROM applications GROUP BY status`),
    query(`SELECT status, count(*)::int AS n FROM support_requests GROUP BY status`),
    query(`SELECT count(*)::int AS n FROM members`),
    query(`SELECT reference, full_name, type, status, created_at FROM applications
            ORDER BY created_at DESC LIMIT 8`),
    query(`SELECT count(*)::int AS n FROM notifications WHERE status = 'failed'`),
  ]);

  const byStatus = (rows, key) => rows.find((r) => r.status === key)?.n ?? 0;
  const total = (rows) => rows.reduce((n, r) => n + r.n, 0);

  return (
    <div className="admin__page">
      <h1>Overview</h1>
      <p className="form-hint">Signed in as {ROLE_LABEL[staff.role]}.</p>

      {denied && (
        <p className="form-alert" role="alert" style={{ marginTop: 'var(--space-5)' }}>
          Your role does not have access to that section.
        </p>
      )}

      {mail.rows[0].n > 0 && (
        <p className="form-alert" role="alert" style={{ marginTop: 'var(--space-5)' }}>
          {mail.rows[0].n} notification{mail.rows[0].n === 1 ? '' : 's'} failed to send.
          Run <code>npm run mail:retry</code> on the server.
        </p>
      )}

      <div className="admin__stats">
        <div className="admin__stat">
          <small>New applications</small>
          <b>{byStatus(apps.rows, 'new')}</b>
          <span>{total(apps.rows)} in total</span>
        </div>
        <div className="admin__stat">
          <small>In review</small>
          <b>{byStatus(apps.rows, 'in_review')}</b>
          <span>being worked on</span>
        </div>
        <div className="admin__stat">
          <small>Open requests</small>
          <b>{byStatus(reqs.rows, 'open') + byStatus(reqs.rows, 'in_progress')}</b>
          <span>{total(reqs.rows)} in total</span>
        </div>
        <div className="admin__stat">
          <small>Members</small>
          <b>{members.rows[0].n}</b>
          <span>registered</span>
        </div>
      </div>

      {can(staff.role, 'applications') && (
        <section className="admin__block">
          <div className="admin__block-head">
            <h2>Latest applications</h2>
            <Link className="link-arrow" href="/admin/applications">See all</Link>
          </div>
          {recent.rows.length === 0 ? (
            <p className="account-empty">No applications yet.</p>
          ) : (
            <table className="admin__table">
              <thead>
                <tr><th>Reference</th><th>Name</th><th>Type</th><th>Status</th><th>Received</th></tr>
              </thead>
              <tbody>
                {recent.rows.map((a) => (
                  <tr key={a.reference}>
                    <td><b>{a.reference}</b></td>
                    <td>{a.full_name}</td>
                    <td>{a.type}</td>
                    <td><span className={`track__badge track__badge--${a.status}`}>
                      {(STATUS_LABELS[a.status] ?? [a.status])[0]}
                    </span></td>
                    <td>{fmt(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
