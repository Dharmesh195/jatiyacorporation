'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function StaffBar({ name, role }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <header className="admin__bar">
      <div>
        <b>{name}</b>
        <small>{role}</small>
      </div>
      <button
        className="btn btn--secondary btn--sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await fetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => {});
          router.replace('/admin/login');
          router.refresh();
        }}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
    </header>
  );
}
