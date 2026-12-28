import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getMember } from '@/lib/auth';
import { load, remove } from '@/lib/documents';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Find the document only if it belongs to the caller. This is the authorisation check. */
async function ownedBy(memberId, id) {
  const { rows } = await query(
    `SELECT id, original_name, stored_name, mime_type, size_bytes
       FROM documents WHERE id = $1 AND member_id = $2`,
    [Number(id) || 0, memberId],
  );
  return rows[0] ?? null;
}

export async function GET(req, { params }) {
  const member = await getMember();
  if (!member) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const { id } = await params;
  const doc = await ownedBy(member.id, id);
  // Someone else's document and a non-existent one answer identically.
  if (!doc) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  try {
    const bytes = await load(doc.stored_name);
    return new NextResponse(bytes, {
      headers: {
        'Content-Type': doc.mime_type,
        'Content-Length': String(doc.size_bytes),
        // attachment, so a PDF or image can never execute in the site's own origin
        'Content-Disposition': `attachment; filename="${doc.original_name}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('document read failed', err);
    return NextResponse.json({ error: 'Could not read that file.' }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  const member = await getMember();
  if (!member) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const { id } = await params;
  const doc = await ownedBy(member.id, id);
  if (!doc) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  // Row first: an orphaned file on disk is harmless, a row pointing at nothing is not.
  await query('DELETE FROM documents WHERE id = $1 AND member_id = $2', [doc.id, member.id]);
  await remove(doc.stored_name);
  return NextResponse.json({ ok: true });
}
