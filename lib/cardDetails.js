import { site } from './site.js';

// Benefits and terms per card. Fees are deliberately unset — see DEVELOPMENT-PLAN.md §6:
// a fee cannot be published until the Membership & Service Fees page states it in writing.
export const CARD_DETAILS = {
  personal: {
    kicker: 'For individuals',
    intro: `A membership record for individuals using personal financial consultation from ${site.name}.`,
    benefits: [
      ['user', 'Personal consultation access', 'Consultation on your individual financial requirement for the length of your validity.'],
      ['card', 'A member ID', 'Quote it on any application or support request so our team can find your history.'],
      ['headset', 'Team support', 'Phone, email or a tracked request whenever you need help.'],
      ['clock', 'Priority in the review queue', 'Member applications are picked up ahead of unregistered enquiries.'],
    ],
    suited: [
      'You are applying for yourself, not a business',
      'You expect more than one consultation in a year',
      'You want a single reference for all your enquiries',
    ],
    applyHref: '/apply/personal',
  },
  business: {
    kicker: 'For businesses and firms',
    intro: `A membership record for business owners and firms using ${site.name} business financial consultation.`,
    benefits: [
      ['building', 'Business consultation access', 'Consultation on your business financial requirement for the length of your validity.'],
      ['card', 'A member ID for the business', 'One reference covering every enquiry raised for the firm.'],
      ['headset', 'Team support', 'Phone, email or a tracked request whenever you need help.'],
      ['users', 'More than one contact', 'Name the people at your firm who may raise requests against the membership.'],
    ],
    suited: [
      'The requirement is for a business, firm or company',
      'More than one person may raise enquiries',
      'You want business enquiries kept separate from personal ones',
    ],
    applyHref: '/apply/business',
  },
  premium: {
    kicker: 'For premium members',
    intro: `The Premium Service Card from ${site.name}, with its own validity and consultation benefits.`,
    benefits: [
      ['shield', 'Premium consultation access', 'Consultation benefits as listed for the premium membership.'],
      ['card', 'Member ID and validity', 'Both shown on your card, and quotable on any request.'],
      ['headset', 'Team support', 'Phone, email or a tracked request whenever you need help.'],
      ['trend', 'Review of your options as they change', 'Guidance revisited during your validity rather than only once.'],
    ],
    suited: [
      'You want consultation revisited through the year',
      'You are comparing options over a longer period',
      'A shorter validity suits you better than a 12-month term',
    ],
    applyHref: '/support/new',
    applyLabel: 'Ask about this card',
  },
};

export const CARD_TERMS = [
  'A service card is a membership record for consultation services. It is not a credit card, debit card or payment instrument, and cannot be used to spend or withdraw money.',
  'Membership gives you access to consultation. It does not guarantee approval of any financial product. Approval, interest rate and amount are decided by the financial institution or NBFC under its own policies.',
  'Benefits apply only for the validity shown on the card. Contact us before your validity ends if you wish to continue.',
  'Your member ID identifies you to our team. Do not share it with anyone who is not acting for you.',
];
