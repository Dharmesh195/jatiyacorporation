// Trusts x-forwarded-for only because the app is meant to sit behind one proxy.
// If it is ever exposed directly, this must change — a client can set the header.
export const clientIp = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
  req.headers.get('x-real-ip') ||
  null;
