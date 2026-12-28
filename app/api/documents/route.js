import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getMember } from '@/lib/auth';
import { rateLimit } from '@/lib/rateLimit';
import { validateUpload, store, remove, safeName, MAX_BYTES } from '@/lib/documents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const member = await getMember();
  if (!member) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const limit = rateLimit(`upload:${member.id}`, { limit: 20, windowMs: 60 * 60 * 1000 });
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many uploads in the last hour. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  let form;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Could not read the upload.' }, { status: 400 });
  }

  const file = form.get('file');
  const kind = String(form.get('kind') ?? '');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ errors: { file: 'Choose a file to upload.' } }, { status: 422 });
  }

  // Check the declared size before reading, so an oversized file is never buffered.
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { errors: { file: 'That file is over 5 MB. Please upload a smaller one.' } },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { ok, errors, type } = validateUpload({ kind, size: buffer.length, buffer });
  if (!ok) return NextResponse.json({ errors }, { status: 422 });

  // An application id is only accepted if it belongs to this member.
  let applicationId = null;
  const rawAppId = form.get('applicationId');
  if (rawAppId) {
    const { rows } = await query(
      'SELECT id FROM applications WHERE id = $1 AND member_id = $2',
      [Number(rawAppId) || 0, member.id],
    );
    if (rows.length === 0) {
      return NextResponse.json({ errors: { applicationId: 'Unknown application.' } }, { status: 422 });
    }
    applicationId = rows[0].id;
  }

  let storedName;
  try {
    storedName = await store(buffer, type.ext);
    const { rows } = await query(
      `INSERT INTO documents
         (member_id, application_id, kind, original_name, stored_name, mime_type, size_bytes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`,
      [member.id, applicationId, kind, safeName(file.name), storedName, type.mime, buffer.length],
    );

    await query(
      `INSERT INTO audit_log (actor, action, subject_type, subject_id, meta)
       VALUES ($1, 'document.uploaded', 'document', $2, $3)`,
      [`member:${member.id}`, rows[0].id, { kind, bytes: buffer.length }],
    ).catch(() => {});

    return NextResponse.json({ id: rows[0].id, kind, name: safeName(file.name) }, { status: 201 });
  } catch (err) {
    console.error('document upload failed', err);
    // The file is on disk but unreferenced: an ID document nobody can reach and nobody
    // will delete. Drop it rather than leave PII orphaned in storage.
    if (storedName) await remove(storedName).catch(() => {});
    // A rejected virus scan is the user's problem to act on, not a server fault.
    if (err.userMessage) return NextResponse.json({ error: err.userMessage }, { status: 422 });
    return NextResponse.json({ error: 'Could not save the file. Please try again.' }, { status: 500 });
  }
}
