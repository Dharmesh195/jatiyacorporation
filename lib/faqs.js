import { site } from './site.js';

// Grouped for /faqs. The homepage shows the first `homepageCount` across all groups.
export const FAQ_GROUPS = [
  {
    id: 'consultation',
    title: 'Consultation',
    items: [
      [`What is financial consultation at ${site.name}?`,
       'It is a consultation where our team reviews the details you share about your personal or business financial requirement and guides you on suitable options and next steps.'],
      ['Should I choose personal or business consultation?',
       'Choose personal consultation for an individual requirement. Choose business consultation if the requirement is for your business, firm or company.'],
      ['Does a consultation guarantee financial services approval?',
       'No. We provide financial consultation and guidance. Any approval, interest rate or financial services amount is decided by the financial institution or NBFC under its own policies.'],
      ['Do you lend money yourselves?',
       `No. ${site.name} is a financial consultancy. We do not lend, and we are not a bank or an NBFC. We help you understand the options available to you and what the next steps are.`],
    ],
  },
  {
    id: 'applying',
    title: 'Applying',
    items: [
      ['How do I apply?',
       'Select a consultation type, fill in the online form with your details and submit it. Our team reviews the information and contacts you about the next steps.'],
      ['How long does the application take?',
       'The form itself takes a few minutes. Our team then reviews what you have shared and contacts you on the mobile number you gave us.'],
      ['What documents do I need to start?',
       'Nothing is needed to submit the form. If documents are required for your specific requirement, our team will tell you which ones after the review.'],
      ['Can I apply for both personal and business consultation?',
       'Yes. Submit a separate application for each, so each requirement is reviewed on its own terms.'],
      ['I made a mistake in my application. Can I correct it?',
       'Raise a request with your reference number and tell us what needs changing. Our team will update the application.'],
    ],
  },
  {
    id: 'cards',
    title: 'Service cards',
    items: [
      ['What are the service cards?',
       `${site.name} offers the Personal, Business and Premium Service Cards. Each card's page lists its validity and the consultation benefits it includes.`],
      ['Is a service card the same as a credit or debit card?',
       'No. A service card is a membership record for your consultation services. It is not a payment card and cannot be used to spend or withdraw money.'],
      ['What happens when my card validity ends?',
       'Your membership benefits end with the validity shown on your card. Contact us before it ends if you want to continue.'],
      ['Which card should I choose?',
       'Choose the Personal card for an individual requirement, the Business card if you run a business or firm. Compare all three on the card pages.'],
    ],
  },
  {
    id: 'tracking',
    title: 'Tracking and support',
    items: [
      ['How do I check the status of my application?',
       'Go to Track a request and enter the reference number we gave you along with the mobile number you applied with. We ask for both so nobody else can see your details.'],
      ['I lost my reference number. What now?',
       'Raise a request or call us with the mobile number you applied with, and our team will find it for you.'],
      ['How do I raise a complaint?',
       'Use Raise a request and choose Complaint as the category. You will get a reference number you can track.'],
    ],
  },
  {
    id: 'coverage',
    title: 'Coverage',
    items: [
      ['Is the service available in my city?',
       `${site.name} offers consultation across India through a digital process. If you are unsure, contact us and our team will confirm.`],
      ['Do I need to visit an office?',
       'No. The application and the consultation run digitally, so you can apply from anywhere in India.'],
    ],
  },
];

// The homepage shows a short selection; /faqs shows everything.
export const HOMEPAGE_FAQS = [
  FAQ_GROUPS[0].items[0],
  FAQ_GROUPS[0].items[1],
  FAQ_GROUPS[1].items[0],
  FAQ_GROUPS[2].items[0],
  FAQ_GROUPS[0].items[2],
  FAQ_GROUPS[4].items[0],
];

export const faqJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_GROUPS.flatMap((g) =>
    g.items.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  ),
});
