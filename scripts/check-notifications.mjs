// Alerting hook for the mail/SMS queue. Exits non-zero when deliveries have been failing
// long enough that someone should look — point cron or your monitoring at it:
//
//   */15 * * * *  cd /srv/zatiya && node scripts/check-notifications.mjs || mail -s 'Zatiya: notifications failing' ops@example.com
//
// Thresholds via env: STUCK_MINUTES (default 30), MAX_FAILED (default 5).
import './env.mjs';
import { query } from '../lib/db.js';

const STUCK_MINUTES = Number(process.env.STUCK_MINUTES || 30);
const MAX_FAILED = Number(process.env.MAX_FAILED || 5);

const { rows } = await query(
  `SELECT status,
          count(*)::int                       AS n,
          min(created_at)                     AS oldest,
          max(last_error)                     AS sample
     FROM notifications
    WHERE status IN ('queued','failed')
      AND created_at < now() - ($1 || ' minutes')::interval
    GROUP BY status`,
  [STUCK_MINUTES],
);

if (rows.length === 0) {
  console.log(`ok: nothing queued or failed for more than ${STUCK_MINUTES} minutes`);
  process.exit(0);
}

let bad = false;
for (const r of rows) {
  const line = `${r.status}: ${r.n} older than ${STUCK_MINUTES}m (oldest ${r.oldest.toISOString()})`;
  if (r.status === 'failed' || r.n > MAX_FAILED) {
    bad = true;
    console.error(`ALERT ${line}\n  last error: ${String(r.sample || '').slice(0, 300)}`);
  } else {
    console.log(`note  ${line}`);
  }
}

// A stuck queue means applicants are not being told their reference number. Loud by design.
if (bad) console.error('\nRun `npm run mail:retry` after fixing the cause.');
process.exit(bad ? 1 : 0);
