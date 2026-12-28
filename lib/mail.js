import { query } from './db.js';
import { site } from './site.js';

// Resend is a plain HTTPS POST, so no SDK dependency. Set RESEND_API_KEY and MAIL_FROM
// to turn real sending on; without them every notification is queued and marked
// 'skipped', which is what you want in development.
const API_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.MAIL_FROM || `${site.name} <onboarding@resend.dev>`;
const TEAM = process.env.TEAM_INBOX || site.email;

async function send({ recipient, subject, body }) {
  if (!API_KEY) return { status: 'skipped', error: 'RESEND_API_KEY not set' };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [recipient], subject, text: body }),
  });

  if (res.ok) return { status: 'sent', error: null };
  const detail = await res.text().catch(() => '');
  return { status: 'failed', error: `${res.status} ${detail}`.slice(0, 500) };
}

/**
 * Queue a notification, then try to deliver it. Never throws: the caller's request must
 * succeed even when mail is down, because the record itself is already saved.
 */
export async function notify({ recipient, subject, body, aboutType = null, aboutId = null }) {
  let id = null;
  try {
    const { rows } = await query(
      `INSERT INTO notifications (recipient, subject, body, about_type, about_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [recipient, subject, body, aboutType, aboutId],
    );
    id = rows[0].id;
  } catch (err) {
    console.error('could not queue notification', err);
    return;   // nothing else to do; the parent record is still saved
  }

  try {
    const { status, error } = await send({ recipient, subject, body });
    await query(
      `UPDATE notifications
          SET status = $2, attempts = attempts + 1, last_error = $3,
              sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE NULL END
        WHERE id = $1`,
      [id, status, error],
    );
    if (status === 'failed') console.error(`notification ${id} failed: ${error}`);
  } catch (err) {
    console.error(`notification ${id} threw`, err);
    await query(
      `UPDATE notifications SET status='failed', attempts=attempts+1, last_error=$2 WHERE id=$1`,
      [id, String(err).slice(0, 500)],
    ).catch(() => {});
  }
}

/** Fire the applicant and team emails for a new application. */
export function notifyApplication(app, reference) {
  const label = app.type === 'business' ? 'business' : 'personal';
  const jobs = [
    notify({
      recipient: TEAM,
      subject: `New ${label} application ${reference} — ${app.fullName}`,
      aboutType: 'application',
      body: [
        `A new ${label} consultation application has come in.`,
        ``,
        `Reference:  ${reference}`,
        `Name:       ${app.fullName}`,
        `Phone:      ${app.phone}`,
        `Email:      ${app.email || '—'}`,
        `Location:   ${app.city}, ${app.state}`,
        `Amount:     ₹${app.amount.toLocaleString('en-IN')}`,
        `Purpose:    ${app.purpose}`,
        app.businessName ? `Business:   ${app.businessName}` : null,
        app.gstin ? `GSTIN:      ${app.gstin}` : null,
        app.monthlyIncome ? `Income:     ₹${app.monthlyIncome.toLocaleString('en-IN')}/month` : null,
        app.notes ? `\nNotes:\n${app.notes}` : null,
      ].filter((l) => l !== null).join('\n'),
    }),
  ];

  if (app.email) {
    jobs.push(notify({
      recipient: app.email,
      subject: `We have your application — ${reference}`,
      aboutType: 'application',
      body: [
        `Hello ${app.fullName},`,
        ``,
        `Thank you for applying for ${label} financial consultation with ${site.name}.`,
        ``,
        `Your reference number is ${reference}. Please keep it for any follow-up.`,
        ``,
        `Our team will review the details you shared and contact you on ${app.phone}`,
        `about the next steps.`,
        ``,
        `Please note: this is a financial consultation. Any approval, interest rate or`,
        `amount is decided by the financial institution or NBFC under its own policies.`,
        ``,
        `If you need us sooner, call ${site.phone} or reply to this email.`,
        ``,
        `— ${site.name}`,
      ].join('\n'),
    }));
  }

  return Promise.allSettled(jobs);
}

/** Fire the requester and team emails for a new support request. */
export function notifySupportRequest(req, reference) {
  const jobs = [
    notify({
      recipient: TEAM,
      subject: `Support request ${reference} — ${req.subject}`,
      aboutType: 'support_request',
      body: [
        `Reference: ${reference}`,
        `Category:  ${req.category}`,
        `Name:      ${req.name}`,
        `Phone:     ${req.phone}`,
        `Email:     ${req.email || '—'}`,
        ``,
        `Subject: ${req.subject}`,
        ``,
        req.body,
      ].join('\n'),
    }),
  ];

  if (req.email) {
    jobs.push(notify({
      recipient: req.email,
      subject: `We have your request — ${reference}`,
      aboutType: 'support_request',
      body: [
        `Hello ${req.name},`,
        ``,
        `We have received your request and our team will look into it.`,
        ``,
        `Your reference number is ${reference}.`,
        `Track it any time at ${process.env.SITE_URL || 'http://localhost:3000'}/support/track`,
        `using that reference and the mobile number you gave us.`,
        ``,
        `Subject: ${req.subject}`,
        ``,
        `— ${site.name}`,
      ].join('\n'),
    }));
  }

  return Promise.allSettled(jobs);
}
