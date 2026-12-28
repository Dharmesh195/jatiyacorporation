import Link from 'next/link';
import Icon from '@/components/Icon';
import StaffBar from '@/components/StaffBar';
import AdminNav from '@/components/AdminNav';
import { getStaff } from '@/lib/adminAuth';
import { ADMIN_NAV, can, ROLE_LABEL } from '@/lib/roles';
import { site } from '@/lib/site';

export const metadata = { robots: 'noindex, nofollow' };

export default async function AdminLayout({ children }) {
  const staff = await getStaff();

  // The login page renders inside this layout too, so there is no chrome without a session.
  if (!staff) return children;

  const nav = ADMIN_NAV.filter(([, , perm]) => !perm || can(staff.role, perm));

  return (
    <div className="admin">
      <aside className="admin__side">
        <Link className="brand" href="/admin">
          <span className="brand__mark brand__mark--sm" aria-hidden="true">Z</span>
          <span className="brand__text">
            <span className="brand__name">{site.name}</span>
            <span className="brand__sub">{ROLE_LABEL[staff.role]}</span>
          </span>
        </Link>

        <AdminNav items={nav.map(([href, label]) => [href, label])} />

        <div className="admin__side-foot">
          <Link className="link-arrow" href="/">View the site <Icon name="arrow" sm /></Link>
        </div>
      </aside>

      <div className="admin__main">
        <StaffBar name={staff.name} role={ROLE_LABEL[staff.role]} />
        <main id="main">{children}</main>
      </div>
    </div>
  );
}
