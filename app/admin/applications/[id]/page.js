import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { can, APPLICATION_STATUSES } from '@/lib/roles';
import { STATUS_LABELS } from '@/lib/validate';
import { setApplicationStatus, assignApplication } from '../../actions';

export const dynamic = 'force-dynamic';

const fmtFull = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
const kb = (n) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export default async function ApplicationDetail({ params }) {
  const staff = await requireStaff('applications');
  const { id } = await params;
  const appId = Number(id);
  if (!Number.isInteger(appId) || appId <= 0) notFound();

  const [app, docs, log, staffList] = await Promise.all([
    query(
      `SELECT a.*, s.name AS assigned_name
         FROM applications a LEFT JOIN staff s ON s.id = a.assigned_staff_id
        WHERE a.id = $1`,
      [appId],
    ),
    query(
      `SELECT id, kind, original_name, size_bytes, created_at FROM documents
        WHERE application_id = $1 ORDER BY created_at DESC`,
      [appId],
    ),
    query(
      `SELECT actor, action, meta, created_at FROM audit_log
        WHERE subject_type = 'application' AND subject_id = $1
        ORDER BY created_at DESC LIMIT 30`,
      [appId],
    ),
    query(`SELECT id, name, role FROM staff WHERE active = true ORDER BY name`),
  ]);

  if (app.rows.length === 0) notFound();
  const a = app.rows[0];
  const writable = can(staff.role, 'applications:write');

  return (
    <div className="admin__page">
      <p className="form-hint"><Link href="/admin/applications">← Applications</Link></p>
      <div className="admin__block-head">
        <div>
          <h1>{a.reference}</h1>
          <p className="form-hint">Received {fmtFull(a.created_at)}</p>
        </div>
        <span className={`track__badge track__badge--${a.status}`}>
          {(STATUS_LABELS[a.status] ?? [a.status])[0]}
        </span>
      </div>

      <div className="admin__cols">
        <div>
          <section className="admin__block">
            <h2>Applicant</h2>
            <dl className="admin__dl">
              <div><dt>Name</dt><dd>{a.full_name}</dd></div>
              <div><dt>Phone</dt><dd><a href={`tel:+91${a.phone}`}>+91 {a.phone}</a></dd></div>
              <div><dt>Email</dt><dd>{a.email ? <a href={`mailto:${a.email}`}>{a.email}</a> : '—'}</dd></div>
              <div><dt>Location</dt><dd>{a.city}, {a.state}</dd></div>
              <div><dt>Type</dt><dd>{a.type}</dd></div>
              <div><dt>Amount</dt><dd>{inr(a.amount)}</dd></div>
              <div><dt>Purpose</dt><dd>{a.purpose}</dd></div>
              <div><dt>Monthly income</dt><dd>{a.monthly_income ? inr(a.monthly_income) : '—'}</dd></div>
              {a.business_name && <div><dt>Business</dt><dd>{a.business_name}</dd></div>}
              {a.gstin && <div><dt>GSTIN</dt><dd>{a.gstin}</dd></div>}
              <div><dt>Assigned to</dt><dd>{a.assigned_name ?? 'Nobody'}</dd></div>
            </dl>
            {a.notes && (
              <>
                <h3 style={{ marginTop: 'var(--space-6)', fontSize: 'var(--fs-h4)' }}>Their notes</h3>
                <p style={{ marginTop: '.5rem', whiteSpace: 'pre-wrap' }}>{a.notes}</p>
              </>
            )}
          </section>

          <section className="admin__block">
            <h2>Documents</h2>
            {docs.rows.length === 0 ? (
              <p className="account-empty">Nothing attached to this application.</p>
            ) : (
              <ul className="docs__list" role="list">
                {docs.rows.map((d) => (
                  <li key={d.id}>
                    <div className="docs__meta">
                      <b>{d.original_name}</b>
                      <small>{d.kind} · {kb(d.size_bytes)}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="form-hint" style={{ marginTop: 'var(--space-4)' }}>
              Staff download is not built — files are reachable only by the member who
              uploaded them. Ask them to send anything you need to review.
            </p>
          </section>

          <section className="admin__block">
            <h2>History</h2>
            {log.rows.length === 0 ? (
              <p className="account-empty">No recorded changes.</p>
            ) : (
              <ul className="admin__log" role="list">
                {log.rows.map((e, i) => (
                  <li key={i}>
                    <b>{e.action}</b>
                    <small>{e.actor} · {fmtFull(e.created_at)}</small>
                    {e.meta?.note && <p>{e.meta.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside>
          {writable ? (
            <>
              <section className="admin__block">
                <h2>Change status</h2>
                <form action={setApplicationStatus}>
                  <input type="hidden" name="id" value={a.id} />
                  <div className="form-row">
                    <label htmlFor="status">New status</label>
                    <select id="status" name="status" defaultValue={a.status}>
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s}>{(STATUS_LABELS[s] ?? [s])[0]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row" style={{ marginTop: 'var(--space-4)' }}>
                    <label htmlFor="note">Note <span className="form-hint">optional</span></label>
                    <textarea id="note" name="note" rows={3} maxLength={1000} />
                    <p className="form-hint">
                      Included in the email if you move this to Contacted or Guidance sent.
                    </p>
                  </div>
                  <button className="btn btn--primary btn--block" type="submit"
                    style={{ marginTop: 'var(--space-4)' }}>Save status</button>
                </form>
              </section>

              <section className="admin__block">
                <h2>Assign</h2>
                <form action={assignApplication}>
                  <input type="hidden" name="id" value={a.id} />
                  <div className="form-row">
                    <label htmlFor="staffId">Owner</label>
                    <select id="staffId" name="staffId" defaultValue={a.assigned_staff_id ?? ''}>
                      <option value="">Nobody</option>
                      {staffList.rows.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                      ))}
                    </select>
                  </div>
                  <button className="btn btn--secondary btn--block" type="submit"
                    style={{ marginTop: 'var(--space-4)' }}>Assign</button>
                </form>
              </section>
            </>
          ) : (
            <section className="admin__block">
              <h2>Read only</h2>
              <p className="account-empty">Your role can view applications but not change them.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
