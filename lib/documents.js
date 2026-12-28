import { randomBytes } from 'node:crypto';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { DOC_KINDS, DOC_KIND_VALUES, MAX_BYTES, ACCEPT_ATTR } from './documentTypes.js';

export { DOC_KINDS, MAX_BYTES, ACCEPT_ATTR };

// Outside the web root on purpose: nothing here is reachable by URL. The only way to a
// file is /api/documents/[id], which checks ownership first.
export const STORAGE_DIR = path.join(process.cwd(), 'storage', 'documents');

// A declared Content-Type is attacker-controlled, so the first bytes decide the type.
const SIGNATURES = [
  { mime: 'application/pdf', ext: 'pdf', test: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  { mime: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: 'image/png',
    ext: 'png',
    test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
];

/** Decide the real type from the bytes. Returns null when it is not one we accept. */
export function sniff(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) return null;
  return SIGNATURES.find((s) => s.test(buffer)) ?? null;
}

/** Strip anything that could escape the storage directory or confuse a download header. */
export function safeName(name) {
  // A browser on Windows sends backslash-separated names, which POSIX basename() does
  // not split on, so normalise them first.
  const normalised = String(name ?? '').replace(/\\/g, '/');
  const base = path.basename(normalised).replace(/[\r\n"]/g, '');
  const cleaned = base.replace(/[^\w.() -]/g, '_').replace(/_{2,}/g, '_').trim();
  return (cleaned || 'document').slice(0, 120);
}

export function validateUpload({ kind, size, buffer }) {
  const errors = {};
  if (!DOC_KIND_VALUES.includes(kind)) errors.kind = 'Choose what this document is.';
  if (!(size > 0)) errors.file = 'Choose a file to upload.';
  else if (size > MAX_BYTES) errors.file = 'That file is over 5 MB. Please upload a smaller one.';

  let type = null;
  if (!errors.file) {
    type = sniff(buffer);
    if (!type) errors.file = 'Only PDF, JPG and PNG files are accepted.';
  }

  return { ok: Object.keys(errors).length === 0, errors, type };
}

/** Write the bytes under a random name. The original name is only ever a label. */
/**
 * Virus scan, via a clamd daemon over TCP (INSTREAM). Returns null when clean.
 *
 * Fails CLOSED: if CLAMD_HOST is set but the daemon cannot be reached, the upload is
 * rejected rather than waved through — a scanner that silently stops scanning is worse
 * than none, because nobody notices. With CLAMD_HOST unset, scanning is off and
 * `validateUpload`'s magic-byte check is the only barrier; see README before launch.
 */
async function scan(buffer) {
  const host = process.env.CLAMD_HOST;
  if (!host) return null;
  const port = Number(process.env.CLAMD_PORT || 3310);
  const net = await import('node:net');

  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    let reply = '';
    const done = (v) => { socket.destroy(); resolve(v); };
    socket.setTimeout(Number(process.env.CLAMD_TIMEOUT_MS || 20000));
    socket.on('timeout', () => done('Could not scan this file for viruses. Please try again.'));
    socket.on('error', () => done('Could not scan this file for viruses. Please try again.'));
    socket.on('data', (d) => { reply += d.toString(); });
    socket.on('end', () => {
      if (/\bOK\b/.test(reply) && !/FOUND/.test(reply)) return resolve(null);
      if (/FOUND/.test(reply)) return resolve('This file failed our virus scan and was not saved.');
      resolve('Could not scan this file for viruses. Please try again.');
    });
    socket.on('connect', () => {
      socket.write('zINSTREAM\0');
      // INSTREAM is length-prefixed chunks, terminated by a zero-length chunk.
      for (let i = 0; i < buffer.length; i += 65536) {
        const chunk = buffer.subarray(i, i + 65536);
        const len = Buffer.alloc(4);
        len.writeUInt32BE(chunk.length);
        socket.write(len);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
  });
}

export async function store(buffer, ext) {
  const infected = await scan(buffer);
  if (infected) throw Object.assign(new Error(infected), { userMessage: infected });
  await mkdir(STORAGE_DIR, { recursive: true });
  const storedName = `${Date.now()}-${randomBytes(12).toString('hex')}.${ext}`;
  await writeFile(path.join(STORAGE_DIR, storedName), buffer, { mode: 0o600 });
  return storedName;
}

/** Read a stored file. `storedName` always comes from the database, never from a URL. */
export async function load(storedName) {
  const full = path.join(STORAGE_DIR, path.basename(storedName));
  if (!full.startsWith(STORAGE_DIR + path.sep)) throw new Error('path escape');
  return readFile(full);
}

export async function remove(storedName) {
  const full = path.join(STORAGE_DIR, path.basename(storedName));
  if (!full.startsWith(STORAGE_DIR + path.sep)) throw new Error('path escape');
  await unlink(full).catch(() => {});
}
