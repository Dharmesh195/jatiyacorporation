import { redirect } from 'next/navigation';
import Link from 'next/link';
import SiteChrome from '@/components/SiteChrome';
import LoginForm from '@/components/LoginForm';
import Icon from '@/components/Icon';
import { getMember } from '@/lib/auth';
import { site } from '@/lib/site';

export const metadata = {
  title: `Customer login | ${site.name}`,
  description: 'Sign in with your mobile number to see your applications, service card and requests.',
  robots: 'noindex, follow',
};

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }) {
  if (await getMember()) redirect('/account');
  const { next } = await searchParams;
  const safeNext = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? next
    : '/account';

  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker"><span className="kicker__mark"><Icon name="user" sm /></span>Members</p>
          <h1>Customer login</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            See your applications, your service card and your support requests in one place.
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container login-grid">
          <LoginForm next={safeNext} />
          <aside className="hm-faq__aside">
            <h3>No account yet?</h3>
            <p>
              You do not need to register. Apply for a consultation, then sign in with the same
              mobile number — we will link your application automatically.
            </p>
            <Link className="btn btn--secondary btn--block" href="/apply/personal">Apply for personal</Link>
            <Link className="btn btn--secondary btn--block" href="/apply/business">Apply for business</Link>
            <p className="form-hint" style={{ marginTop: 'var(--space-5)' }}>
              Just want a status? <Link href="/support/track">Track without signing in</Link>.
            </p>
          </aside>
        </div>
      </section>
    </SiteChrome>
  );
}
