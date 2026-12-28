import Link from 'next/link';
import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { can, APPLICATION_STATUSES } from '@/lib/roles';
import { STATUS_LABELS } from '@/lib/validate';

export const dynamic = 'force-dynamic';

const fmt = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
const PAGE_SIZE = 25;

export default async function ApplicationsQueue({ searchParams }) {
  const staff = await requireStaff('applications');
  const sp = await searchParams;

  // Only values from the allow-list ever reach SQL.
  const status = APPLICATION_STATUSES.includes(sp.status) ? sp.status : null;
  const type = ['personal', 'business'].includes(sp.type) ? sp.type : null;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';
  const page = Math.max(1, Number(sp.page) || 1);

  const where = [];
  const params = [];
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  if (type) { params.push(type); where.push(`type = $${params.length}`); }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(reference ILIKE $${params.length} OR full_name ILIKE $${params.length} OR phone ILIKE $${params.length})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows, count] = await Promise.all([
    query(
      `SELECT id, reference, full_name, phone, type, amount, city, state, status, created_at
         FROM applications ${clause}
        ORDER BY created_at DESC
        LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      params,
    ),
    query(`SELECT count(*)::int AS n FROM applications ${clause}`, params),
  ]);

  const pages = Math.max(1, Math.ceil(count.rows[0].n / PAGE_SIZE));
  const link = (patch) => {
    const next = new URLSearchParams();
    if (status) next.set('status', status);
    if (type) next.set('type', type);
    if (q) next.set('q', q);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, String(v));
    }
    const s = next.toString();
    return `/admin/applications${s ? `?${s}` : ''}`;
  };

  return (
    <div className="admin__page">
      <div className="admin__block-head">
        <div>
          <h1>Applications</h1>
          <p className="form-hint">{count.rows[0].n} matching</p>
        </div>
        {can(staff.role, 'export') && (
          <a className="btn btn--secondary btn--sm" href={`/api/admin/export${status ? `?status=${status}` : ''}`}>
            Export CSV
          </a>
        )}
      </div>

      <form className="admin__filters" method="get">
        <input type="search" name="q" defaultValue={q} placeholder="Reference, name or phone" aria-label="Search" />
        <select name="status" defaultValue={status ?? ''} aria-label="Status">
          <option value="">Any status</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{(STATUS_LABELS[s] ?? [s])[0]}</option>
          ))}
        </select>
        <select name="type" defaultValue={type ?? ''} aria-label="Type">
          <option value="">Any type</option>
          <option value="personal">Personal</option>
          <option value="business">Business</option>
        </select>
        <button className="btn btn--primary btn--sm" type="submit">Filter</button>
        <Link className="btn btn--ghost btn--sm" href="/admin/applications">Clear</Link>
      </form>

      {rows.rows.length === 0 ? (
        <p className="account-empty">Nothing matches those filters.</p>
      ) : (
        <table className="admin__table">
          <thead>
            <tr>
              <th>Reference</th><th>Name</th><th>Phone</th><th>Type</th>
              <th>Amount</th><th>Location</th><th>Status</th><th>Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.rows.map((a) => (
              <tr key={a.id}>
                <td><Link href={`/admin/applications/${a.id}`}><b>{a.reference}</b></Link></td>
                <td>{a.full_name}</td>
                <td>{a.phone}</td>
                <td>{a.type}</td>
                <td>{inr(a.amount)}</td>
                <td>{a.city}, {a.state}</td>
                <td><span className={`track__badge track__badge--${a.status}`}>
                  {(STATUS_LABELS[a.status] ?? [a.status])[0]}
                </span></td>
                <td>{fmt(a.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {pages > 1 && (
        <nav className="admin__pager" aria-label="Pages">
          {page > 1 && <Link className="btn btn--secondary btn--sm" href={link({ page: page - 1 })}>Previous</Link>}
          <span className="form-hint">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn--secondary btn--sm" href={link({ page: page + 1 })}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
