'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <button
      className="btn btn--secondary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        router.replace('/');
        router.refresh();
      }}
    >
      <Icon name="arrow" sm />{busy ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
