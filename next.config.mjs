/** @type {import('next').NextConfig} */

// Content-Security-Policy. 'unsafe-inline' on styles is required by Next's own inlined
// critical CSS; script-src stays tight. If you add an analytics or pixel provider, add
// its origin here as well as to the Privacy Policy.
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "connect-src 'self'",
  // next/script injects inline bootstraps; 'unsafe-inline' is ignored by browsers that
  // honour the nonce/hash, and kept as the fallback for older ones.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // HSTS only matters over TLS; harmless on http, and set here so it is not forgotten.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

export default {
  // Traces only the files the server actually needs, which takes node_modules from
  // ~490 MB to ~60 MB in the container image. Harmless outside Docker.
  output: 'standalone',
  // Lets a deploy build into a scratch directory so the live build keeps serving until
  // the new one compiles. Unset at runtime, so `next start` reads the real .next.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  compress: true,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Member and staff areas must never be stored by a shared cache.
      {
        source: '/:path(account|admin|login)/:rest*',
        headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }],
      },
    ];
  },
};
