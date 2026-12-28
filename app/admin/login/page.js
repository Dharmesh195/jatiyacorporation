import { redirect } from 'next/navigation';
import StaffLoginForm from '@/components/StaffLoginForm';
import { getStaff } from '@/lib/adminAuth';
import { site } from '@/lib/site';

export const metadata = { title: `Staff sign in | ${site.name}`, robots: 'noindex, nofollow' };
export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  if (await getStaff()) redirect('/admin');

  return (
    <main className="admin-login" id="main">
      <div className="admin-login__panel">
        <div className="brand" style={{ marginBottom: 'var(--space-6)' }}>
          <span className="brand__mark" aria-hidden="true">Z</span>
          <span className="brand__text">
            <span className="brand__name">{site.name}</span>
            <span className="brand__sub">Staff access</span>
          </span>
        </div>
        <StaffLoginForm />
      </div>
    </main>
  );
}
