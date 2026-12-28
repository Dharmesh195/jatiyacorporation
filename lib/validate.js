// Shared by the form and the API route. The API is the trust boundary: it always re-runs this.

export const STATES = [
  'Andaman & Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh',
  'Chhattisgarh','Dadra & Nagar Haveli and Daman & Diu','Delhi','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jammu & Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep',
  'Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry',
  'Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand',
  'West Bengal',
];

const TYPES = ['personal', 'business'];
const PURPOSES = ['personal-need', 'home', 'vehicle', 'education', 'working-capital', 'expansion', 'equipment', 'other'];

const str = (v) => (typeof v === 'string' ? v.trim() : String(v ?? ''));

// Strip a +91 / 91 / 0 prefix only when exactly 10 digits remain, so a genuine number
// that itself starts "91" is not truncated.
const digits = (v) => {
  const raw = str(v).replace(/[\s-]/g, '');
  const m = raw.match(/^(?:\+?91|0)?(\d{10})$/);
  return m ? m[1] : raw;
};

export function validateApplication(input) {
  const errors = {};
  const type = str(input.type).toLowerCase();
  if (!TYPES.includes(type)) errors.type = 'Choose personal or business consultation.';

  const fullName = str(input.fullName);
  if (fullName.length < 2 || fullName.length > 120) errors.fullName = 'Enter your full name.';

  const phone = digits(input.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a 10-digit Indian mobile number.';

  const email = str(input.email).toLowerCase();
  if (email && (email.length > 190 || !/^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$/.test(email))) {
    errors.email = 'Enter a valid email address, or leave it blank.';
  }

  const state = str(input.state);
  if (!STATES.includes(state)) errors.state = 'Select your state.';

  const city = str(input.city);
  if (city.length < 2 || city.length > 80) errors.city = 'Enter your city.';

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount < 50000 || amount > 100000000) {
    errors.amount = 'Enter an amount between ₹50,000 and ₹10 crore.';
  }

  const purpose = str(input.purpose);
  if (!PURPOSES.includes(purpose)) errors.purpose = 'Select what the requirement is for.';

  const monthlyIncome = input.monthlyIncome === '' || input.monthlyIncome == null
    ? null : Number(input.monthlyIncome);
  if (monthlyIncome !== null && (!Number.isFinite(monthlyIncome) || monthlyIncome < 0 || monthlyIncome > 100000000)) {
    errors.monthlyIncome = 'Enter a valid monthly income.';
  }

  const businessName = str(input.businessName);
  if (type === 'business' && (businessName.length < 2 || businessName.length > 160)) {
    errors.businessName = 'Enter your business or firm name.';
  }

  const gstin = str(input.gstin).toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]{2}$/.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN, or leave it blank.';
  }

  if (!input.consent) errors.consent = 'Please agree before submitting.';

  const notes = str(input.notes);
  if (notes.length > 1000) errors.notes = 'Keep notes under 1000 characters.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: {
      type, fullName, phone, email: email || null, state, city,
      amount: Math.round(amount), purpose,
      monthlyIncome: monthlyIncome === null ? null : Math.round(monthlyIncome),
      businessName: type === 'business' ? businessName : null,
      gstin: gstin || null,
      notes: notes || null,
    },
  };
}

export const PURPOSE_OPTIONS = {
  personal: [
    ['personal-need', 'Personal requirement'], ['home', 'Home'], ['vehicle', 'Vehicle'],
    ['education', 'Education'], ['other', 'Other'],
  ],
  business: [
    ['working-capital', 'Working capital'], ['expansion', 'Expansion'], ['equipment', 'Equipment'],
    ['vehicle', 'Commercial vehicle'], ['other', 'Other'],
  ],
};

// ---------------------------------------------------------------------------
// Support requests
// ---------------------------------------------------------------------------

export const CATEGORY_OPTIONS = [
  ['application', 'About my application'],
  ['service-card', 'About a service card'],
  ['payment', 'Payment or fees'],
  ['document', 'Documents'],
  ['complaint', 'Complaint'],
  ['other', 'Something else'],
];

const CATEGORIES = CATEGORY_OPTIONS.map(([v]) => v);

export function validateSupportRequest(input) {
  const errors = {};

  const name = str(input.name);
  if (name.length < 2 || name.length > 120) errors.name = 'Enter your name.';

  const phone = digits(input.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a 10-digit Indian mobile number.';

  const email = str(input.email).toLowerCase();
  if (email && (email.length > 190 || !/^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$/.test(email))) {
    errors.email = 'Enter a valid email address, or leave it blank.';
  }

  const category = str(input.category);
  if (!CATEGORIES.includes(category)) errors.category = 'Choose what this is about.';

  const subject = str(input.subject);
  if (subject.length < 4 || subject.length > 160) errors.subject = 'Enter a short subject.';

  const body = str(input.body);
  if (body.length < 10 || body.length > 4000) {
    errors.body = 'Describe the issue in at least 10 characters.';
  }

  if (!input.consent) errors.consent = 'Please agree before submitting.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, phone, email: email || null, category, subject, body },
  };
}

// Lookup needs both halves, so a reference alone cannot be used to fish for records.
export function validateTrackLookup(input) {
  const errors = {};

  const reference = str(input.reference).toUpperCase().replace(/\s/g, '');
  if (!/^Z[CR]-\d{6}$/.test(reference)) {
    errors.reference = 'Enter a reference like ZC-001234 or ZR-001234.';
  }

  const phone = digits(input.phone);
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter the mobile number you applied with.';

  return { ok: Object.keys(errors).length === 0, errors, value: { reference, phone } };
}

export const STATUS_LABELS = {
  // applications
  new: ['Received', 'We have your application and it is in the queue for review.'],
  in_review: ['In review', 'Our team is going through the details you shared.'],
  contacted: ['Contacted', 'Our team has reached out to you about this application.'],
  guidance_sent: ['Guidance sent', 'We have shared our guidance and the next steps with you.'],
  closed: ['Closed', 'This application is closed. Contact us if you need to reopen it.'],
  rejected: ['Not proceeding', 'We are not taking this application further. Contact us to discuss.'],
  // support requests
  open: ['Open', 'Your request is logged and waiting with our team.'],
  in_progress: ['In progress', 'Our team is working on your request.'],
  waiting: ['Waiting on you', 'We need something from you before we can continue.'],
  resolved: ['Resolved', 'We have resolved this request.'],
};
