import { requireStaff } from '@/lib/adminAuth';
import { query } from '@/lib/db';
import { saveUpdate, setUpdatePublished } from '../actions';

export const dynamic = 'force-dynamic';
const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export default async function UpdatesAdmin() {
  await requireStaff('updates');
  const { rows } = await query(
    'SELECT slug, title, summary, published_at, created_at FROM updates ORDER BY created_at DESC LIMIT 100',
  );

  return (
    <div className="admin__page">
      <h1>Updates</h1>
      <p className="form-hint">Published notices appear on /updates.</p>

      <div className="admin__cols">
        <div>
          <section className="admin__block">
            <h2>Existing notices</h2>
            {rows.length === 0 ? (
              <p className="account-empty">Nothing written yet.</p>
            ) : (
              <table className="admin__table">
                <thead><tr><th>Title</th><th>Published</th><th /></tr></thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.slug}>
                      <td><b>{u.title}</b>{u.summary && <><br /><small>{u.summary}</small></>}</td>
                      <td>{u.published_at
                        ? fmt(u.published_at)
                        : <span className="track__badge track__badge--closed">Draft</span>}</td>
                      <td>
                        <form action={setUpdatePublished}>
                          <input type="hidden" name="slug" value={u.slug} />
                          <input type="hidden" name="publish" value={u.published_at ? 'false' : 'true'} />
                          <button className="btn btn--ghost btn--sm" type="submit">
                            {u.published_at ? 'Unpublish' : 'Publish'}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <aside>
          <section className="admin__block">
            <h2>Write a notice</h2>
            <form action={saveUpdate}>
              <div className="form-row">
                <label htmlFor="title">Title</label>
                <input id="title" name="title" type="text" maxLength={160} required />
                <p className="form-hint">Re-using a title overwrites that notice.</p>
              </div>
              <div className="form-row" style={{ marginTop: 'var(--space-4)' }}>
                <label htmlFor="summary">Summary <span className="form-hint">shown in the list</span></label>
                <input id="summary" name="summary" type="text" maxLength={300} />
              </div>
              <div className="form-row" style={{ marginTop: 'var(--space-4)' }}>
                <label htmlFor="body">Body</label>
                <textarea id="body" name="body" rows={8} required />
              </div>
              <div className="form-consent" style={{ marginTop: 'var(--space-5)', paddingTop: 'var(--space-5)' }}>
                <label>
                  <input type="checkbox" name="publish" />
                  <span>Publish immediately</span>
                </label>
              </div>
              <button className="btn btn--primary btn--block" type="submit">Save notice</button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
