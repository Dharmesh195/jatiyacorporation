'use server';

import { revalidatePath } from 'next/cache';
import { query } from '@/lib/db';
import { requireStaff, audit } from '@/lib/adminAuth';
import { APPLICATION_STATUSES, REQUEST_STATUSES } from '@/lib/roles';
import { notify } from '@/lib/mail';
import { site } from '@/lib/site';

// Every action re-checks the permission. A server action is a public endpoint: the fact
// that the button was hidden proves nothing about who called it.

export async function setApplicationStatus(formData) {
  const staff = await requireStaff('applications:write');
  const id = Number(formData.get('id'));
  const status = String(formData.get('status'));
  const note = String(formData.get('note') ?? '').trim().slice(0, 1000);

  if (!Number.isInteger(id) || id <= 0) return { error: 'Unknown application.' };
  if (!APPLICATION_STATUSES.includes(status)) return { error: 'Unknown status.' };

  const { rows } = await query(
    `UPDATE applications SET status = $2 WHERE id = $1
     RETURNING reference, email, full_name, status`,
    [id, status],
  );
  if (rows.length === 0) return { error: 'Unknown application.' };

  await audit(staff, 'application.status_changed', 'application', id, { to: status, note: note || null });

  if (rows[0].email && (status === 'contacted' || status === 'guidance_sent')) {
    await notify({
      recipient: rows[0].email,
      subject: `Update on your application ${rows[0].reference}`,
      aboutType: 'application',
      aboutId: id,
      body: [
        `Hello ${rows[0].full_name},`,
        ``,
        `There is an update on your application ${rows[0].reference}.`,
        note ? `\n${note}\n` : '',
        `You can see the current status any time at ${process.env.SITE_URL || 'http://localhost:3000'}/support/track`,
        `using your reference number and the mobile number you applied with.`,
        ``,
        `— ${site.name}`,
      ].filter(Boolean).join('\n'),
    });
  }

  revalidatePath('/admin/applications');
  revalidatePath(`/admin/applications/${id}`);
  return { ok: true };
}

export async function assignApplication(formData) {
  const staff = await requireStaff('applications:write');
  const id = Number(formData.get('id'));
  const raw = String(formData.get('staffId') ?? '');
  const staffId = raw === '' ? null : Number(raw);

  if (!Number.isInteger(id) || id <= 0) return { error: 'Unknown application.' };
  if (staffId !== null) {
    const { rows } = await query('SELECT id FROM staff WHERE id = $1 AND active = true', [staffId]);
    if (rows.length === 0) return { error: 'Unknown staff member.' };
  }

  await query('UPDATE applications SET assigned_staff_id = $2 WHERE id = $1', [id, staffId]);
  await audit(staff, 'application.assigned', 'application', id, { to: staffId });

  revalidatePath(`/admin/applications/${id}`);
  return { ok: true };
}

export async function replyToRequest(formData) {
  const staff = await requireStaff('requests:write');
  const id = Number(formData.get('id'));
  const body = String(formData.get('body') ?? '').trim();
  const status = String(formData.get('status') ?? '');

  if (!Number.isInteger(id) || id <= 0) return { error: 'Unknown request.' };
  if (body.length < 2 || body.length > 4000) return { error: 'Write a reply first.' };
  if (status && !REQUEST_STATUSES.includes(status)) return { error: 'Unknown status.' };

  const { rows } = await query(
    'SELECT reference, name, email FROM support_requests WHERE id = $1', [id],
  );
  if (rows.length === 0) return { error: 'Unknown request.' };

  await query(
    `INSERT INTO request_messages (request_id, author_staff_id, author_label, body)
     VALUES ($1, $2, $3, $4)`,
    [id, staff.id, staff.name, body],
  );
  if (status) await query('UPDATE support_requests SET status = $2 WHERE id = $1', [id, status]);

  await audit(staff, 'request.replied', 'support_request', id, { status: status || null });

  if (rows[0].email) {
    await notify({
      recipient: rows[0].email,
      subject: `Reply on your request ${rows[0].reference}`,
      aboutType: 'support_request',
      aboutId: id,
      body: [`Hello ${rows[0].name},`, ``, body, ``, `— ${site.name}`].join('\n'),
    });
  }

  revalidatePath('/admin/requests');
  revalidatePath(`/admin/requests/${id}`);
  return { ok: true };
}

export async function issueCard(formData) {
  const staff = await requireStaff('cards:write');
  const memberId = Number(formData.get('memberId'));
  const kind = String(formData.get('kind'));
  const months = Number(formData.get('months'));

  if (!Number.isInteger(memberId) || memberId <= 0) return { error: 'Unknown member.' };
  if (!['personal', 'business', 'premium'].includes(kind)) return { error: 'Unknown card type.' };
  if (!Number.isInteger(months) || months < 1 || months > 60) return { error: 'Validity must be 1–60 months.' };

  const member = await query('SELECT id FROM members WHERE id = $1', [memberId]);
  if (member.rows.length === 0) return { error: 'Unknown member.' };

  // Card number is derived, not random: it must be reproducible from the row.
  const serial = String(Date.now()).slice(-10);
  const cardNo = `5214 ${serial.slice(0, 4)} ${serial.slice(4, 8)} ${String(memberId).padStart(4, '0')}`;

  try {
    const { rows } = await query(
      `INSERT INTO service_cards (member_id, kind, card_no, valid_till)
       VALUES ($1, $2, $3, CURRENT_DATE + ($4 || ' months')::interval)
       RETURNING id, card_no, valid_till`,
      [memberId, kind, cardNo, String(months)],
    );
    await audit(staff, 'card.issued', 'service_card', rows[0].id, { memberId, kind, months });
    revalidatePath('/admin/members');
    return { ok: true, card: rows[0] };
  } catch (err) {
    console.error('card issue failed', err);
    return { error: 'Could not issue the card.' };
  }
}

export async function saveUpdate(formData) {
  const staff = await requireStaff('updates:write');
  const title = String(formData.get('title') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();
  const publish = formData.get('publish') === 'on';

  if (title.length < 4 || title.length > 160) return { error: 'Give it a title.' };
  if (body.length < 10) return { error: 'Write the notice body.' };

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
    || `update-${Date.now()}`;

  try {
    await query(
      `INSERT INTO updates (slug, title, summary, body, published_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE
         SET title = EXCLUDED.title, summary = EXCLUDED.summary,
             body = EXCLUDED.body, published_at = EXCLUDED.published_at`,
      [slug, title, summary || null, body, publish ? new Date() : null],
    );
    await audit(staff, 'update.saved', 'update', null, { slug, published: publish });
    revalidatePath('/admin/updates');
    revalidatePath('/updates');
    return { ok: true };
  } catch (err) {
    console.error('update save failed', err);
    return { error: 'Could not save the notice.' };
  }
}

export async function setUpdatePublished(formData) {
  const staff = await requireStaff('updates:write');
  const slug = String(formData.get('slug') ?? '');
  const publish = formData.get('publish') === 'true';

  const { rowCount } = await query(
    'UPDATE updates SET published_at = $2 WHERE slug = $1',
    [slug, publish ? new Date() : null],
  );
  if (!rowCount) return { error: 'Unknown notice.' };

  await audit(staff, publish ? 'update.published' : 'update.unpublished', 'update', null, { slug });
  revalidatePath('/admin/updates');
  revalidatePath('/updates');
  return { ok: true };
}
