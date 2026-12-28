#!/usr/bin/env node
// Re-sends notifications still sitting in 'queued' or 'failed'. Run from cron:
//   */15 * * * * cd /path/to/app && npm run mail:retry >> /var/log/zatiya-mail.log 2>&1
import './env.mjs';
import pg from 'pg';

// 'skipped' means no API key was set when the notification was raised. Those are not
// retried by default, because in development that is every row. Pass --include-skipped
// after configuring a key in production to flush the ones that were never attempted.
const includeSkipped = process.argv.includes('--include-skipped');
const MAX_ATTEMPTS = Number(process.env.MAIL_MAX_ATTEMPTS || 5);
const API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM;

if (!API_KEY || !FROM) {
  console.error('RESEND_API_KEY and MAIL_FROM must be set to send mail. Nothing attempted.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const { rows } = await pool.query(
  `SELECT id, recipient, subject, body FROM notifications
    WHERE status = ANY($2) AND attempts < $1
    ORDER BY created_at LIMIT 100`,
  [MAX_ATTEMPTS, includeSkipped ? ['queued', 'failed', 'skipped'] : ['queued', 'failed']],
);

if (rows.length === 0) {
  console.log('nothing to retry');
  await pool.end();
  process.exit(0);
}

let sent = 0;
let failed = 0;

for (const row of rows) {
  let status = 'failed';
  let error = null;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [row.recipient], subject: row.subject, text: row.body }),
    });
    if (res.ok) status = 'sent';
    else error = `${res.status} ${await res.text().catch(() => '')}`.slice(0, 500);
  } catch (err) {
    error = String(err).slice(0, 500);
  }

  await pool.query(
    `UPDATE notifications
        SET status = $2, attempts = attempts + 1, last_error = $3,
            sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE NULL END
      WHERE id = $1`,
    [row.id, status, error],
  );

  if (status === 'sent') sent++;
  else { failed++; console.error(`notification ${row.id} -> ${row.recipient}: ${error}`); }
}

console.log(`retried ${rows.length}: ${sent} sent, ${failed} still failing`);
await pool.end();
