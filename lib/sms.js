import { site } from './site.js';

// MSG91 is a plain HTTPS POST, so no SDK. Without MSG91_AUTH_KEY the code is logged to
// the server console instead of sent, which is what you want in development.
const AUTH_KEY = process.env.MSG91_AUTH_KEY;
const TEMPLATE_ID = process.env.MSG91_TEMPLATE_ID;

export async function sendOtp(phone, code) {
  if (!AUTH_KEY || !TEMPLATE_ID) {
    console.log(`\n  [dev] OTP for +91${phone} is ${code}\n`);
    return { sent: false, reason: 'MSG91 not configured — code logged to the console' };
  }

  try {
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: { authkey: AUTH_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template_id: TEMPLATE_ID,
        mobile: `91${phone}`,
        otp: code,
        sender: process.env.MSG91_SENDER_ID || undefined,
        brand: site.name,
      }),
    });

    if (res.ok) return { sent: true, reason: null };
    const detail = await res.text().catch(() => '');
    console.error(`OTP send failed: ${res.status} ${detail}`);
    return { sent: false, reason: 'Could not send the code. Try again shortly.' };
  } catch (err) {
    console.error('OTP send threw', err);
    return { sent: false, reason: 'Could not send the code. Try again shortly.' };
  }
}
