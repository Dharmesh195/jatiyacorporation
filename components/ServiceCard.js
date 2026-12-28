import { cards } from '@/lib/site';

export default function ServiceCard({ kind = 'personal', mini = false, bare = false, number = '5214 •••• •••• 2048' }) {
  const card = cards[kind] ?? cards.personal;
  const cls = ['svc-card', card.modifier, mini ? 'svc-card--mini' : ''].filter(Boolean).join(' ');
  const type = mini ? card.title.split(' ')[0] : card.title;

  return (
    <div className={cls}>
      <div className="svc-card__top">
        <span className="svc-card__brand">
          <span className="svc-card__logo">Z</span>
          {!bare && (mini ? 'ZATIYA' : 'ZATIYA CORPORATION')}
        </span>
        <span className="svc-card__type">{type}</span>
      </div>
      <span className="svc-card__chip" />
      {!bare && (
        <>
          <p className="svc-card__no">{number}</p>
          <div className="svc-card__foot">
            <span><small>Member name</small><b>Your name here</b></span>
            <span><small>Validity</small><b>{card.validity}</b></span>
          </div>
        </>
      )}
    </div>
  );
}
