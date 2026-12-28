import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { can } from '@/lib/roles';
import { issueCard } from '../actions';

export const dynamic = 'force-dynamic';
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—');

export default async function MembersPage({ searchParams }) {
  const staff = await requireStaff('members');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';

  const { rows } = await query(
    `SELECT m.id, m.name, m.phone, m.email, m.created_at,
            (SELECT count(*)::int FROM applications a WHERE a.member_id = m.id) AS applications,
            c.kind AS card_kind, c.valid_till
       FROM members m
       LEFT JOIN LATERAL (
         SELECT kind, valid_till FROM service_cards
          WHERE member_id = m.id AND status = 'active'
          ORDER BY valid_till DESC LIMIT 1
       ) c ON true
      ${q ? 'WHERE m.name ILIKE $1 OR m.phone ILIKE $1 OR m.email ILIKE $1' : ''}
      ORDER BY m.created_at DESC
      LIMIT 100`,
    q ? [`%${q}%`] : [],
  );

  const canIssue = can(staff.role, 'cards:write');

  return (
    <div className="admin__page">
      <h1>Members</h1>
      <p className="form-hint">{rows.length} shown</p>

      <form className="admin__filters" method="get">
        <input type="search" name="q" defaultValue={q} placeholder="Name, phone or email" aria-label="Search members" />
        <button className="btn btn--primary btn--sm" type="submit">Search</button>
      </form>

      {rows.length === 0 ? (
        <p className="account-empty">No members match.</p>
      ) : (
        <table className="admin__table">
          <thead>
            <tr><th>Member</th><th>Phone</th><th>Email</th><th>Applications</th>
              <th>Active card</th><th>Joined</th>{canIssue && <th>Issue a card</th>}</tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td><b>{m.name}</b><br /><small>ZC-M{String(m.id).padStart(5, '0')}</small></td>
                <td>{m.phone}</td>
                <td>{m.email ?? '—'}</td>
                <td>{m.applications}</td>
                <td>{m.card_kind ? `${m.card_kind} · to ${fmt(m.valid_till)}` : 'None'}</td>
                <td>{fmt(m.created_at)}</td>
                {canIssue && (
                  <td>
                    <form action={issueCard} className="admin__inline-form">
                      <input type="hidden" name="memberId" value={m.id} />
                      <select name="kind" defaultValue="personal" aria-label={`Card type for ${m.name}`}>
                        <option value="personal">Personal</option>
                        <option value="business">Business</option>
                        <option value="premium">Premium</option>
                      </select>
                      <select name="months" defaultValue="12" aria-label={`Validity for ${m.name}`}>
                        <option value="6">6 mo</option>
                        <option value="12">12 mo</option>
                        <option value="24">24 mo</option>
                      </select>
                      <button className="btn btn--secondary btn--sm" type="submit">Issue</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
