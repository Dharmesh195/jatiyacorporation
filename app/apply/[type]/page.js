import { notFound } from 'next/navigation';
import SiteChrome from '@/components/SiteChrome';
import ApplyForm from '@/components/ApplyForm';
import Icon from '@/components/Icon';
import { site } from '@/lib/site';

const COPY = {
  personal: {
    tag: 'For individuals',
    title: 'Apply for personal financial consultation',
    lead: 'Share a few details about your requirement. Our team reviews them and comes back to you with suitable options and next steps.',
  },
  business: {
    tag: 'For businesses',
    title: 'Apply for business financial consultation',
    lead: 'Tell us about your business and what you need. Our team reviews the details and comes back with the options available to you.',
  },
};

export function generateStaticParams() {
  return [{ type: 'personal' }, { type: 'business' }];
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const copy = COPY[type];
  if (!copy) return {};
  return { title: `${copy.title} | ${site.name}`, description: copy.lead };
}

export default async function ApplyPage({ params }) {
  const { type } = await params;
  const copy = COPY[type];
  if (!copy) notFound();

  return (
    <SiteChrome>
      <section className="section apply-head">
          <div className="container">
            <p className="kicker">
              <span className="kicker__mark"><Icon name="file" sm /></span>{copy.tag}
            </p>
            <h1>{copy.title}</h1>
            <p className="lead" style={{ marginTop: 'var(--space-4)' }}>{copy.lead}</p>
            <ul className="hm-hero__trust" role="list" style={{ marginTop: 'var(--space-7)' }}>
              <li><span className="hm-hero__trust-icon"><Icon name="clock" sm /></span>Takes a few minutes</li>
              <li><span className="hm-hero__trust-icon"><Icon name="shield" sm /></span>Your details stay with our team</li>
              <li><span className="hm-hero__trust-icon"><Icon name="headset" sm /></span>We call you back</li>
            </ul>
          </div>
        </section>

        <section className="section section--flush-top">
          <div className="container">
            <ApplyForm type={type} />
          </div>
        </section>
    </SiteChrome>
  );
}
