import SiteChrome from '@/components/SiteChrome';
import SupportForm from '@/components/SupportForm';
import Icon from '@/components/Icon';
import Link from 'next/link';
import { site } from '@/lib/site';

export const metadata = {
  title: `Raise a request | ${site.name}`,
  description: 'Tell our team about an issue with your application, service card or payment, and track it with a reference number.',
};

export default function NewRequestPage() {
  return (
    <SiteChrome>
      <section className="section apply-head">
        <div className="container">
          <p className="kicker">
            <span className="kicker__mark"><Icon name="headset" sm /></span>Support
          </p>
          <h1>Raise a request</h1>
          <p className="lead" style={{ marginTop: 'var(--space-4)' }}>
            Tell us what you need help with. You will get a reference number you can use to track it.
          </p>
          <p style={{ marginTop: 'var(--space-5)' }}>
            Already have a reference? <Link className="link-arrow" href="/support/track">Track your request <Icon name="arrow" sm /></Link>
          </p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container">
          <SupportForm />
        </div>
      </section>
    </SiteChrome>
  );
}
