import SiteChrome from '@/components/SiteChrome';
import TrackForm from '@/components/TrackForm';
import Icon from '@/components/Icon';
import Link from 'next/link';
import { site } from '@/lib/site';

export const metadata = {
  title: `Track a request | ${site.name}`,
  description: 'Check the status of your application or support request using your reference number and mobile number.',
};

export default function TrackPage() {
  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker">
            <span className="kicker__mark"><Icon name="search" sm /></span>Track
          </p>
          <h1>Track your application or request</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            Enter the reference number we gave you and the mobile number you used. We ask for both so
            nobody else can look up your details.
          </p>
          <p style={{ marginTop: 'var(--space-5)' }}>
            Need to raise something new? <Link className="link-arrow" href="/support/new">Raise a request <Icon name="arrow" sm /></Link>
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container">
          <TrackForm />
        </div>
      </section>
    </SiteChrome>
  );
}
