import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { ROLE_LABEL } from '@/lib/roles';

export const dynamic = 'force-dynamic';
const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never');

export default async function StaffPage() {
  await requireStaff('staff');
  const [staffRows, recent] = await Promise.all([
    query('SELECT id, name, phone, email, role, active, last_login_at FROM staff ORDER BY name'),
    query(`SELECT actor, action, subject_type, subject_id, created_at FROM audit_log
            WHERE actor LIKE 'staff:%' ORDER BY created_at DESC LIMIT 40`),
  ]);

  return (
    <div className="admin__page">
      <h1>Staff</h1>
      <p className="form-hint">
        Accounts are created on the server, never through this interface:
        <code> npm run staff:add -- --name &quot;Name&quot; --phone 9876543210 --role consultant</code>
      </p>

      <section className="admin__block">
        <h2>Accounts</h2>
        <table className="admin__table">
          <thead><tr><th>Name</th><th>Phone</th><th>Role</th><th>Status</th><th>Last signed in</th></tr></thead>
          <tbody>
            {staffRows.rows.map((s) => (
              <tr key={s.id}>
                <td><b>{s.name}</b>{s.email && <><br /><small>{s.email}</small></>}</td>
                <td>{s.phone}</td>
                <td>{ROLE_LABEL[s.role]}</td>
                <td>
                  <span className={`track__badge track__badge--${s.active ? 'resolved' : 'closed'}`}>
                    {s.active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td>{fmt(s.last_login_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="form-hint" style={{ marginTop: 'var(--space-4)' }}>
          Disable an account with <code>npm run staff:add -- --phone 9876543210 --deactivate</code>.
          It takes effect on the next request, including on open sessions.
        </p>
      </section>

      <section className="admin__block">
        <h2>Recent staff activity</h2>
        {recent.rows.length === 0 ? (
          <p className="account-empty">Nothing recorded yet.</p>
        ) : (
          <ul className="admin__log" role="list">
            {recent.rows.map((e, i) => (
              <li key={i}>
                <b>{e.action}</b>
                <small>{e.actor} · {e.subject_type}{e.subject_id ? ` #${e.subject_id}` : ''} · {fmt(e.created_at)}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
