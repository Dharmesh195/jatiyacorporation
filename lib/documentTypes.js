// Constants shared by the browser and the server. Kept free of node: imports so a client
// component can read them without pulling fs/path/crypto into the bundle.

export const MAX_BYTES = 5 * 1024 * 1024;

export const DOC_KINDS = [
  ['identity', 'Identity proof (PAN, Aadhaar, passport)'],
  ['address', 'Address proof'],
  ['income', 'Income proof (salary slip, ITR)'],
  ['business', 'Business document (registration, GST)'],
  ['bank', 'Bank statement'],
  ['other', 'Something else'],
];

export const DOC_KIND_VALUES = DOC_KINDS.map(([k]) => k);

export const ACCEPT_ATTR = '.pdf,.jpg,.jpeg,.png';
