# Zatiya Corporation

Personal and business financial consultation site. Next.js (App Router) + PostgreSQL.

## Setup

```bash
npm install
createdb zatiya
cp .env.example .env.local        # then edit DATABASE_URL if needed
npm run db:setup                  # applies db/schema.sql (idempotent)
npm run dev                       # http://localhost:3000
```

`DATABASE_URL` must name the socket directory for peer auth — `pg` does not infer it
the way `psql` does:

```
DATABASE_URL=postgresql:///zatiya?host=/var/run/postgresql
```

With a password instead: `postgresql://user:pass@localhost:5432/zatiya`.

### Authentication

`AUTH_SECRET` is required. It keys the HMAC over OTP codes and session tokens, so changing
it signs everyone out and invalidates pending codes.

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Without `MSG91_AUTH_KEY`, OTP codes are **printed to the server console** instead of being
texted. That is how you sign in during development — and why `npm run test:authz` can work.

### Email (optional in development)

Without `RESEND_API_KEY`, notifications are still queued in the `notifications` table and
marked `skipped` — forms work normally, nothing is sent. To send for real:

```
RESEND_API_KEY=re_xxxxxxxx
MAIL_FROM=Zatiya Corporation <noreply@yourdomain.in>
TEAM_INBOX=team@yourdomain.in     # defaults to site.email
SITE_URL=https://yourdomain.in    # used in tracking links inside emails
```

Delivery never blocks a submission: the record is saved first, and a mail failure is
recorded on the notification row. Drain stuck mail with `npm run mail:retry` (cron it
every 15 minutes). After configuring a key for the first time in production, run it once
with `-- --include-skipped` to flush anything raised before the key existed.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Unit tests for EMI maths and form validation |
| `npm run db:setup` | Apply `db/schema.sql` — safe to re-run |
| `npm run mail:retry` | Re-send notifications stuck in `queued`/`failed` |
| `npm run test:authz` | Live cross-member authorisation suite — needs a running server |
| `npm run test:admin` | Live admin role-enforcement suite — needs a running server |
| `npm run staff:add` | Create or disable a staff account |
| `npm run a11y` | axe-core over every public page + a keyboard-only run — needs a running server |
| `npm run perf` | LCP/CLS on a simulated slow 4G phone — needs a running server |
| `npm run backup` | Database dump + uploaded documents, pruned to `RETAIN_DAYS` |
| `npm run check:notifications` | Exits non-zero when deliveries are stuck — point cron at it |

The live suites take the server's address from `BASE_URL` and read OTP codes from the
log named in `SERVER_LOG`:

```bash
npm run build && PORT=3100 npm start > /tmp/zc.log 2>&1 &
SERVER_LOG=/tmp/zc.log BASE_URL=http://localhost:3100 npm run test:authz
SERVER_LOG=/tmp/zc.log BASE_URL=http://localhost:3100 npm run test:admin
npm run a11y http://localhost:3100
npm run perf http://localhost:3100
```

`test:admin` needs three seeded accounts, and the OTP limiter (3 per number per 15
minutes, in memory) means the suite is not re-runnable back to back — restart the server
between runs:

```bash
node scripts/add-staff.mjs --name "Test Admin"      --phone 9876530001 --role admin
node scripts/add-staff.mjs --name "Test Consultant" --phone 9876530002 --role consultant
node scripts/add-staff.mjs --name "Test Support"    --phone 9876530003 --role support
```

`a11y` and `perf` drive Chromium through `puppeteer-core`; set `CHROME` if yours is not
at `/usr/bin/chromium`. Both are dev-only dependencies and are never bundled.

## Deploying

See [DEPLOY.md](DEPLOY.md) for a full server runbook: packages, database, systemd,
nginx + TLS, cron jobs, virus scanning, and a deploy script that rolls back on failure.
This app needs a VPS, not serverless — DEPLOY.md explains why.

## Before launch

Everything below is wired but deliberately left switched off, because turning it on needs
a decision or a credential that is not mine to make. The site runs without them; it should
not go live without them.

| | What | Why it matters |
|---|---|---|
| ☐ | Fill in the real phone, email and registered office in `lib/site.js` | They are placeholders — `grep -rn 00000 lib/` |
| ☐ | Set `SITE_URL` | Without it `sitemap.xml`, `robots.txt` and every canonical URL say `localhost` |
| ☐ | Set `CLAMD_HOST` and run clamd | Uploads are currently accepted on a magic-byte check alone. With it set, uploads **fail closed** if the daemon dies |
| ☐ | Have a lawyer sign off `lib/legal.js` and drop the draft banner | The six policy pages ship as drafts, marked `noindex`, with `[REVIEW]` notes and blank fees |
| ☐ | Cron `scripts/backup.sh` with `BACKUP_DIR` off this server | A backup on the database's own disk is not a backup |
| ☐ | Cron `scripts/restore-check.sh` monthly | A backup you have never restored is a guess |
| ☐ | Cron `scripts/check-notifications.mjs` into your alerting | A stuck queue means applicants are never told their reference number, silently |
| ☐ | Move the rate limiter out of memory | `lib/rateLimit.js` counts per process, so limits multiply by the number of instances |
| ☐ | Decide whether staff may download member documents | They currently cannot. Needs a lawful basis and per-view audit first |
| ☐ | Set `NEXT_PUBLIC_GA_ID` *and* list the provider in the Privacy Policy | Nothing loads before the visitor accepts, but the policy must still name it |

Known advisory: `npm audit` reports PostCSS issues reachable only through Next's own
build-time dependency. It does not affect the served site and clears with a Next upgrade.

## Layout

```
app/
  layout.js            root shell, fonts, JSON-LD
  page.js              homepage — composes the section components
  variables.css        design tokens; every other style reads from here
  style.css            base + components + sections
  apply/[type]/        /apply/personal and /apply/business
  company/ contact/ faqs/ updates/
  cards/[kind]/        /cards/personal | business | premium
  legal/[slug]/        six policy pages — DRAFTS, see lib/legal.js
  login/               OTP sign-in
  account/             member dashboard (applications, requests, card, documents)
  admin/               staff area — login, overview, applications, requests,
                       members, updates, staff; actions.js holds the mutations
  support/new/         raise a request
  support/track/       look up an application or request by reference + phone
  api/applications/            POST — validates, stores, notifies
  api/support-requests/        POST — same, for support requests
  api/support-requests/track/  POST — reference + phone lookup
components/            one file per homepage section, plus Header/Footer/HelpDock
lib/
  site.js              contact details and card definitions — edit here, not in markup
  db.js                pg pool (cached across dev reloads)
  emi.js               EMI formula + ₹ formatting
  validate.js          form rules, shared by the client and the API
  rateLimit.js         per-IP submission limit
  mail.js              notification queue + email templates
  faqs.js              FAQ content, grouped; shared by the homepage and /faqs
  legal.js             legal page drafts and their review markers
  cardDetails.js       per-card benefits and terms
  auth.js              member OTP codes, sessions, getMember()
  adminAuth.js         staff OTP, staff sessions, requireStaff(), audit()
  roles.js             the permission matrix — edit here, not in pages
  csv.js               export escaping (formula injection)
  sms.js               OTP delivery (MSG91; logs to console when unconfigured)
  documents.js         upload validation, magic-byte sniffing, disk storage
  documentTypes.js     the constants the browser also needs (no node: imports)
db/schema.sql          tables, constraints, reference-number sequences
storage/documents/     uploaded files — outside the web root, git-ignored
scripts/retry-mail.mjs cron-friendly queue drainer
tests/                 node:test suite
docs/                  the original static homepage, kept as a design reference
```

## Staff accounts

There is no self-signup. Create one on the server:

```bash
npm run staff:add -- --name "Asha Patel" --phone 9876543210 --role admin
npm run staff:add -- --phone 9876543210 --deactivate
```

Roles are `admin`, `consultant` and `support` — see `lib/roles.js` for what each may do.
Staff sign in at `/admin/login` with an OTP to their registered number.

## Conventions

- **Never hard-code a colour, size or radius.** Add or reuse a token in `variables.css`.
- **Never hard-code a phone number, email or address.** They live in `lib/site.js`.
- Sections are server components. Only the ones that need state are `'use client'`:
  Header, CardShowcase, EmiCalculator, Locations, Faq, HelpDock, ApplyForm.
- Scroll reveals are driven by one global observer in `components/PageBehaviour.js`,
  so a new section only needs a `data-reveal` attribute — no client JS of its own.
- The API re-validates every submission with `lib/validate.js`. Client-side validation
  is a convenience only; never the gate.
- The legal pages in `lib/legal.js` are **drafts**. Each shows a banner and marks every
  open decision. Do not remove the banner or the `noindex` until an advisor signs them off.
- Anything behind a login calls `getMember()` first and scopes **every** query by
  `member_id`. Never fetch a record by id alone — `tests/authorization.mjs` exists to catch
  it if someone does.
- Uploaded files are typed by their first bytes, not the declared MIME. Keep it that way.
- **Every admin page and every server action calls `requireStaff(permission)` first.** A
  server action is a public endpoint; hiding the button proves nothing. Two unit tests fail
  the build if a new action or page is missing its gate.
- Permissions belong in `lib/roles.js`. Never compare `staff.role === 'admin'` in a page.
- Saving the record and notifying about it are separate steps. A record is never lost
  because mail was down, and the tracking lookup always needs reference **and** phone, so
  a reference alone reveals nothing.
