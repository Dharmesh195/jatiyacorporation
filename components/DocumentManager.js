'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import { DOC_KINDS, ACCEPT_ATTR, MAX_BYTES } from '@/lib/documentTypes';

const KIND_LABEL = Object.fromEntries(DOC_KINDS);
const kb = (n) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
const fmt = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function DocumentManager({ initial = [], applications = [] }) {
  const router = useRouter();
  const [docs, setDocs] = useState(initial);
  const [kind, setKind] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  async function upload(e) {
    e.preventDefault();
    setErrors({}); setMessage('');

    const file = fileRef.current?.files?.[0];
    const local = {};
    if (!kind) local.kind = 'Choose what this document is.';
    if (!file) local.file = 'Choose a file to upload.';
    else if (file.size > MAX_BYTES) local.file = 'That file is over 5 MB. Please upload a smaller one.';
    if (Object.keys(local).length) { setErrors(local); return; }

    const data = new FormData();
    data.append('file', file);
    data.append('kind', kind);
    if (applicationId) data.append('applicationId', applicationId);

    setBusy(true);
    try {
      const res = await fetch('/api/documents', { method: 'POST', body: data });
      const json = await res.json().catch(() => ({}));

      if (res.status === 201) {
        setDocs((d) => [
          { id: json.id, kind, original_name: json.name, size_bytes: file.size,
            created_at: new Date().toISOString(), verified_at: null },
          ...d,
        ]);
        if (fileRef.current) fileRef.current.value = '';
        setKind(''); setApplicationId('');
        setMessage('Uploaded.');
        router.refresh();
        return;
      }
      if (json.errors) { setErrors(json.errors); return; }
      setMessage(json.error || 'Upload failed. Please try again.');
    } catch {
      setMessage('We could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  async function removeDoc(id) {
    const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setDocs((d) => d.filter((x) => x.id !== id));
      router.refresh();
    } else {
      setMessage('Could not delete that file.');
    }
  }

  return (
    <div className="docs">
      <form className="docs__upload" onSubmit={upload} noValidate>
        <div className="form-grid">
          <div className="form-row">
            <label htmlFor="doc-kind">What is this document?</label>
            <select
              id="doc-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-invalid={errors.kind ? 'true' : undefined}
            >
              <option value="">Select a type</option>
              {DOC_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {errors.kind && <p className="form-error">{errors.kind}</p>}
          </div>

          {applications.length > 0 && (
            <div className="form-row">
              <label htmlFor="doc-app">For which application? <span className="form-hint">optional</span></label>
              <select id="doc-app" value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>
                <option value="">Not specific to one</option>
                {applications.map((a) => <option key={a.id} value={a.id}>{a.reference}</option>)}
              </select>
            </div>
          )}

          <div className="form-row form-row--full">
            <label htmlFor="doc-file">File</label>
            <input
              id="doc-file"
              ref={fileRef}
              type="file"
              accept={ACCEPT_ATTR}
              aria-invalid={errors.file ? 'true' : undefined}
            />
            <p className="form-hint">PDF, JPG or PNG. Up to 5 MB.</p>
            {errors.file && <p className="form-error">{errors.file}</p>}
          </div>
        </div>

        {message && <p className="form-note" role="status">{message}</p>}

        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? 'Uploading…' : 'Upload document'}<Icon name="arrow" className="btn__arrow" />
        </button>
      </form>

      {docs.length === 0 ? (
        <p className="account-empty">
          No documents uploaded. Our team will tell you which ones are needed, if any.
        </p>
      ) : (
        <ul className="docs__list" role="list">
          {docs.map((d) => (
            <li key={d.id}>
              <span className="docs__icon"><Icon name="file" sm /></span>
              <div className="docs__meta">
                <b>{d.original_name}</b>
                <small>
                  {KIND_LABEL[d.kind] ?? d.kind} · {kb(d.size_bytes)} · {fmt(d.created_at)}
                  {d.verified_at ? ' · Verified' : ''}
                </small>
              </div>
              <a className="btn btn--ghost btn--sm" href={`/api/documents/${d.id}`}>Download</a>
              <button
                className="btn btn--ghost btn--sm docs__remove"
                onClick={() => removeDoc(d.id)}
                aria-label={`Delete ${d.original_name}`}
              >
                <Icon name="close" sm />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
