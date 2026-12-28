import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { can, REQUEST_STATUSES } from '@/lib/roles';
import { STATUS_LABELS } from '@/lib/validate';
import { replyToRequest } from '../../actions';

export const dynamic = 'force-dynamic';
const fmtFull = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function RequestDetail({ params }) {
  const staff = await requireStaff('requests');
  const { id } = await params;
  const reqId = Number(id);
  if (!Number.isInteger(reqId) || reqId <= 0) notFound();

  const [reqRow, messages] = await Promise.all([
    query('SELECT * FROM support_requests WHERE id = $1', [reqId]),
    query(
      `SELECT author_label, author_staff_id, body, created_at FROM request_messages
        WHERE request_id = $1 ORDER BY created_at`,
      [reqId],
    ),
  ]);
  if (reqRow.rows.length === 0) notFound();

  const r = reqRow.rows[0];
  const writable = can(staff.role, 'requests:write');

  return (
    <div className="admin__page">
      <p className="form-hint"><Link href="/admin/requests">← Requests</Link></p>
      <div className="admin__block-head">
        <div>
          <h1>{r.reference}</h1>
          <p className="form-hint">{r.category} · raised {fmtFull(r.created_at)}</p>
        </div>
        <span className={`track__badge track__badge--${r.status}`}>
          {(STATUS_LABELS[r.status] ?? [r.status])[0]}
        </span>
      </div>

      <div className="admin__cols">
        <div>
          <section className="admin__block">
            <h2>{r.subject}</h2>
            <p className="admin__thread-meta">
              {r.name} · <a href={`tel:+91${r.phone}`}>+91 {r.phone}</a>
              {r.email && <> · <a href={`mailto:${r.email}`}>{r.email}</a></>}
            </p>
            <p style={{ whiteSpace: 'pre-wrap', marginTop: 'var(--space-5)' }}>{r.body}</p>
          </section>

          <section className="admin__block">
            <h2>Replies</h2>
            {messages.rows.length === 0 ? (
              <p className="account-empty">No replies yet.</p>
            ) : (
              <ul className="admin__thread" role="list">
                {messages.rows.map((m, i) => (
                  <li key={i} className={m.author_staff_id ? 'is-staff' : ''}>
                    <small>{m.author_label} · {fmtFull(m.created_at)}</small>
                    <p>{m.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside>
          {writable ? (
            <section className="admin__block">
              <h2>Reply</h2>
              <form action={replyToRequest}>
                <input type="hidden" name="id" value={r.id} />
                <div className="form-row">
                  <label htmlFor="body">Your reply</label>
                  <textarea id="body" name="body" rows={7} maxLength={4000} required />
                  <p className="form-hint">
                    {r.email ? 'Emailed to the customer.' : 'No email on file — call them instead.'}
                  </p>
                </div>
                <div className="form-row" style={{ marginTop: 'var(--space-4)' }}>
                  <label htmlFor="status">Set status</label>
                  <select id="status" name="status" defaultValue={r.status}>
                    {REQUEST_STATUSES.map((s) => (
                      <option key={s} value={s}>{(STATUS_LABELS[s] ?? [s])[0]}</option>
                    ))}
                  </select>
                </div>
                <button className="btn btn--primary btn--block" type="submit"
                  style={{ marginTop: 'var(--space-4)' }}>Send reply</button>
              </form>
            </section>
          ) : (
            <section className="admin__block">
              <h2>Read only</h2>
              <p className="account-empty">Your role can read requests but not reply.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
