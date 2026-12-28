# Zatiya Corporation — Website Development Plan

**Status:** All 7 phases delivered and verified. What remains is configuration and
sign-off, not code — see *Before launch* in the README.
**Stack:** Next.js 15 + React 19 + PostgreSQL 17, plain JavaScript.
**Reference analysed:** `makwanacorporate.in` — token-driven design system, no CSS
framework, server-rendered pages, database-backed forms. The design approach was adopted;
the implementation here is our own.

---

## 1. What exists now

**Phases 1–3 (partial) are built and verified.** Next.js 15 App Router + React 19 +
PostgreSQL 17, plain JavaScript, no CSS or UI framework.

| Area | State |
|---|---|
| Homepage | All 14 sections, ported to React components, server-rendered |
| Design system | `app/variables.css` tokens + `app/style.css`; nothing hard-codes a colour |
| Apply flow | `/apply/personal` and `/apply/business` — real form, real validation |
| API | `POST /api/applications` — validates, rate-limits, stores, audit-logs |
| Database | 5 tables with CHECK constraints, indexes, `updated_at` trigger, reference sequences |
| Support requests | `/support/new` — form, API, `ZR-` reference, email both ways |
| Track request | `/support/track` — reference + phone lookup, status timeline |
| Notifications | Durable `notifications` queue, Resend transport, cron-able retry script |
| Content pages | Company, FAQs, Contact, Updates, 3 card pages, 6 legal pages — no dead links |
| Member area | OTP login, httpOnly sessions, dashboard, document upload and download |
| Admin | Staff login, role-gated queues, status workflow, replies, cards, updates, CSV export |
| Tests | 50 unit tests, plus two live suites: 25-check member authorisation and 41-check admin access |

Build output: homepage static, apply pages SSG, API dynamic. ~113 kB first-load JS.

**Verified end to end:** valid personal and business applications store and return a
reference (`ZC-001002`, `ZC-001003`); invalid payloads return 422 with per-field errors;
a forged `type` is rejected; the honeypot returns a fake 202 without writing; malformed
JSON returns 400; the 6th submission from one IP inside 10 minutes returns 429. Rows and
audit-log entries were read back from Postgres to confirm.

**Two bugs were found and fixed during that testing** — worth knowing, because both would
have reached production silently:

1. `pg` does not infer the Unix socket directory the way `psql` does, so
   `postgresql:///zatiya` fell back to TCP and failed SCRAM auth. The connection string
   now names `?host=/var/run/postgresql`.
2. The phone normaliser stripped a leading `91` unconditionally, truncating any genuine
   10-digit number that itself starts with 91 (e.g. `9123456780`). It now strips a
   prefix only when exactly 10 digits remain. A regression test covers it.

**Not built yet:** nothing from Phases 1–6. The legal pages exist but are unsigned
drafts, which is the remaining launch blocker.

---

## 2. Stack

- **Next.js 15 (App Router) + React 19** — one app, not a separate API server. Server
  components render the brochure sections with no client JS; only the interactive ones
  (`Header`, `CardShowcase`, `EmiCalculator`, `Locations`, `Faq`, `HelpDock`, `ApplyForm`)
  ship JavaScript. No Express, no CORS, no proxy, no second deploy.
- **PostgreSQL 17** via `pg`, one pooled connection per process.
- **Plain JavaScript, no TypeScript.** Add it if the team wants it; nothing here depends
  on its absence.
- **No CSS framework.** The token file carries the design. Tailwind would be more code
  for the same page.
- **Four runtime dependencies total:** `next`, `react`, `react-dom`, `pg`.

Deploy anywhere Node 20+ runs — a VPS with `npm start` behind nginx, or Vercel with a
managed Postgres. Put Cloudflare in front for TLS, caching and bot filtering.

---

## 3. Page inventory

| Page | Route | Notes |
|---|---|---|
| Home | `/` | **Done** |
| Company / About | `/company` | **Done** |
| Apply (personal) | `/apply/personal` | **Done** — form + API + storage |
| Apply (business) | `/apply/business` | **Done** — form + API + storage |
| Service cards ×3 | `/cards/{personal\|business\|premium}` | **Done** |
| EMI calculator | `/emi-calculator` | Homepage version works; a full page with an amortisation table is still open |
| Contact | `/contact` | **Done** — channels, no duplicate form |
| Raise a request | `/support/new` | **Done** — form, API, `ZR-` reference |
| Track request | `/support/track` | **Done** — reference + phone lookup |
| FAQs | `/faqs` | **Done** — grouped, FAQPage JSON-LD |
| Important updates | `/updates` | **Done** — reads the `updates` table |
| Customer login | `/login` | **Done** — OTP on phone |
| Member dashboard | `/account` | **Done** — applications, requests, card, documents |
| Legal ×6 | `/legal/{slug}` | **Done as drafts** — banner + review markers, `noindex` |
| Admin | `/admin/*` | **Done** — role-gated |
| Applications API | `/api/applications` | **Done** |
| Support request API | `/api/support-requests` | **Done** |
| Track API | `/api/support-requests/track` | **Done** |

---

## 4. Data model

Live in `db/schema.sql` — the authoritative version, with CHECK constraints, indexes and
the reference-number sequences. Summary:

```
members          id, name, phone, email, password, kyc_status, created_at
applications     id, member_id?, type(personal|business), full_name, phone, email,
                 city, state, amount, purpose, employment, monthly_income,
                 business_name?, gstin?, status, assigned_to, created_at
service_cards    id, member_id, kind, card_no, issued_on, valid_till, status
support_requests id, reference, member_id?, name, phone, email, category,
                 subject, body, status, created_at
request_messages id, request_id, author, body, created_at
updates          id, title, slug, body, published_at
documents        id, owner_type, owner_id, path, kind, verified_at
audit_log        id, actor, action, subject_type, subject_id, meta, created_at
```

Phone is the real identity key for Indian users — it is indexed, and treated as PII.

Reference numbers (`ZC-001002`, `ZR-001002`) come from a Postgres sequence default, so the
database guarantees uniqueness and the application never generates-and-retries.

---

## 5. Phases

### Phase 1 — Design system and homepage ✅ done
Tokens, every section, the EMI calculator, the location filter, the FAQ accordion.

### Phase 2 — App shell and apply flow ✅ done
Next.js scaffold, section components, `lib/site.js` as the single source of contact
details, `/apply/[type]`, `POST /api/applications`, schema, rate limiting, honeypot,
audit log, unit tests.

### Phase 3 — Remaining content pages ✅ done
- `/company`, `/faqs`, `/contact`, `/updates`, `/cards/[kind]` ×3, `/legal/[slug]` ×6.
- FAQ content moved to `lib/faqs.js` and the accordion to `components/Accordion.js`, so the
  homepage and `/faqs` share one implementation instead of two copies.
- Page chrome lives in `components/SiteChrome.js`; a new page is one file.
- `/updates` reads from the new `updates` table and handles three states: populated, empty,
  and database-unavailable. Unpublished rows are excluded.
- **No contact form.** It would duplicate `/support/new`, which already stores, references
  and tracks. `/contact` gives the channels and points there.
- **Legal pages ship as drafts.** Each renders a banner saying so, and every point needing
  a real commitment is marked "Needs a decision" in the page itself. They are `noindex`
  until signed off. See §6 — this is the gating item for launch, not a content task.
- **Verified:** all 18 pages return 200; `/cards/bogus` and `/legal/bogus` return 404; a
  crawl of all 20 distinct internal links found no dead link and every `#anchor` resolving;
  unpublished updates do not leak to the page.

### Phase 4 — Notification and support requests ✅ done
Built ahead of Phase 3, which it does not depend on.
- `lib/mail.js` — writes every notification to the `notifications` table *before*
  attempting delivery, so a mail outage leaves something to retry instead of losing it.
  Resend over plain `fetch`, no SDK dependency. Without an API key, rows are marked
  `skipped` and forms work normally.
- `POST /api/support-requests` + `/support/new`, returning a `ZR-` reference.
- `POST /api/support-requests/track` + `/support/track`, keyed on reference **and** phone.
- `npm run mail:retry` drains stuck mail; cron it every 15 minutes.
- **Verified:** a support request stores and returns `ZR-001001`; both the team and
  applicant notifications are queued; with a deliberately invalid API key the transport
  records `failed` with the 401 body **while the request still returns 201**, proving mail
  cannot fail a submission; a status change in the database surfaces in the tracking
  response via the `updated_at` trigger; the retry script re-sends `failed` rows and
  ignores `skipped` ones unless `--include-skipped` is passed.

### Phase 5 — Member area ✅ done
- **OTP login, no passwords.** One auth path, so there is no weaker one to attack. Codes
  are HMAC'd with `AUTH_SECRET` before storage, expire in 10 minutes, allow 5 attempts,
  and are single-use. The attempt counter increments *before* the comparison, so a crash
  cannot buy a free guess. Rate limited per phone (5/15min) and per IP (15/15min).
- **Sessions** are 256-bit random tokens, stored only as an HMAC, in an httpOnly +
  SameSite=Lax cookie, 30-day expiry, revocable by deleting the row. No JWT, so there is
  no secret to rotate and no token that outlives its revocation.
- **Applications are adopted on first login.** Anyone who applied before registering finds
  their history already there, matched on phone — otherwise the dashboard would be empty
  for exactly the people most likely to use it.
- **Documents** are stored outside the web root under random names with mode 0600, and the
  only route to one checks `member_id` first. The declared MIME type is ignored; the first
  bytes decide (PDF/JPEG/PNG only), because a renamed script otherwise walks straight in.
  Served as `attachment` with `nosniff` so nothing can execute in the site's origin.
- **Done when — met.** `tests/authorization.mjs` signs in two real members and asserts 25
  properties. All pass: neither dashboard leaks the other's reference or name; A cannot
  download, delete, or attach to B's records (404/422, identical to a missing record, so
  nothing is learned from the difference); a forged token, a replayed OTP and a
  post-logout cookie are all rejected; the cookie carries HttpOnly, SameSite and Path.

**Still open in this phase:** no password or email fallback, so a member who changes phone
number must contact support — a deliberate trade, revisit if it generates ticket volume.
Session list and "sign out everywhere" are not built.

### Phase 6 — Admin ✅ done
- **Staff are a separate trust domain.** Their own table, their own session store, their
  own cookie (`zc_staff`, SameSite=Strict, 12-hour expiry vs the member's 30 days). The
  OTP hash is namespaced, so the same code cannot match across domains. The two code paths
  never meet — that is the cheapest guarantee that a member session cannot pass a staff
  check, and it is tested directly.
- **No self-signup.** Accounts come from `npm run staff:add`; `--deactivate` revokes, and
  it takes effect on the next request, including on open sessions.
- **Roles live in `lib/roles.js` as data**, not as scattered string comparisons: admin,
  consultant, support. The nav hides what a role cannot use, and every page *and every
  server action* re-checks the permission — a server action is a public endpoint, so
  hiding the button proves nothing about who called it.
- `/admin` overview with queue counts and a warning when notifications have failed;
  applications queue with filter, search and paging; application detail with the status
  workflow, assignment and history; request inbox with threaded replies; member list with
  card issuing; updates editor; staff list with recent activity.
- **Every write is audited** with actor, role, subject and metadata.
- **CSV export** is role-gated at the API, sends a UTF-8 BOM so Excel reads Indian names
  correctly, and escapes fields that start with `=`, `+`, `-` or `@` so a stored value
  cannot execute as a formula when the file is opened.
- **Verified:** `tests/admin-access.mjs` asserts 41 properties, all passing — every admin
  page redirects when signed out; a member session (and a member token moved into the staff
  cookie) cannot reach `/admin` or export; an unregistered number gets an identical
  response and no code, so staff cannot be enumerated; each of the three roles is allowed
  and denied exactly the sections it should be; export is 403 for support; a deactivated
  account loses access on the next request; logout kills the session. Two unit tests read
  `actions.js` and the admin pages and fail if any action or page is missing its
  `requireStaff` gate, or performs a database write before checking.

**Deliberately not built:** staff cannot download member documents. Member-uploaded files
stay reachable only by the member who uploaded them. Add it in Phase 7 only with a
documented lawful basis and an audit entry per view — see §6.

### Phase 7 — Launch ✅ done

| Item | Done | Verified by |
|---|---|---|
| Per-page metadata | Every route has `metadata` or `generateMetadata`; `metadataBase` + canonical from `SITE_URL` | Build output |
| `sitemap.xml` | `app/sitemap.js`, 12 public URLs. Admin, account, login and the legal drafts excluded — a sitemap should not list `noindex` pages | `curl /sitemap.xml` |
| `robots.txt` | `app/robots.js`, disallows `/admin`, `/account`, `/login`, `/api/`, `/legal/` | `curl /robots.txt` |
| `FAQPage` JSON-LD | Already shipped on `/faqs` in Phase 4 | — |
| Consent gate | `components/CookieConsent.js`. Nothing pre-ticked, Reject is the same size as Accept, nothing loads before a choice, choice stored under `zc_consent` | `npm run a11y` asserts the size ratio, that Reject fires no event and that no analytics script appears |
| Analytics | `components/Analytics.js` — renders nothing unless `NEXT_PUBLIC_GA_ID` is set *and* consent was given; ad storage denied by default | Same suite |
| Self-hosted fonts | `next/font/google` for Inter and Manrope; the render-blocking `fonts.googleapis.com` stylesheet is gone, hero weights preloaded | Zero `fonts.googleapis` requests; two `_next/static/media/*.p.woff2` preloads |
| Security headers | CSP, HSTS, `nosniff`, `X-Frame-Options`, Referrer-Policy, Permissions-Policy, COOP; `no-store` on `/account`, `/admin`, `/login` | `curl -I` |
| Accessibility | axe-core over 15 pages plus a keyboard-only run of nav, drawer, accordion, sliders and the apply form | **0 violations at any impact level**; `npm run a11y` |
| Contrast | Two tokens were below AA and drove all 16 contrast failures: `--subtle` 3.1:1 → 5.6:1, `--warning` 3.4:1 → 5.5:1 | Recomputed and re-audited |
| Performance | LCP **1508 ms**, CLS **0.000** on the homepage under throttled slow 4G + 4× CPU; other pages under 500 ms | `npm run perf` — target was < 2000 ms |
| Backups | `scripts/backup.sh` — dump + documents, `0600`, atomic, verified before it prunes, prune only after a good backup. `scripts/restore-check.sh` restores into a throwaway database and counts rows | Full backup → restore round trip |
| Upload scanning | clamd INSTREAM in `lib/documents.js`, **fail-closed**: with `CLAMD_HOST` set and the daemon down, uploads are refused, not saved unscanned | 3 unit tests + live: infected → 422 and nothing written; daemon down → 422 |
| Queue alerting | `scripts/check-notifications.mjs` exits non-zero when deliveries are stuck | Run against a live database |

Fixed along the way, all found by the audit rather than reported:

- The logo link's `aria-label` omitted the visible tagline, so its accessible name did not
  contain its visible text. Dropped the label; the link text already names the company.
- `aria-expanded` sat on a plain `div` in the accordion (a critical violation). Moved the
  CSS hook to `data-open`; the button inside always had the real attribute.
- The help dock was outside every landmark. It is an `<aside>` now.
- The footer, legal sidebar and `/updates` empty states jumped to `h4`/`h3`, skipping a
  level. Levels corrected, sizes kept — level is semantics, size is presentation.
- A phone number inside running text was distinguishable by colour alone.
- Range inputs had no focus ring.
- The apply form mounted its error alert only when an error existed, which races the
  announcement, and never said how many fields failed. There is a persistent live region now.
- An upload that passed scanning but failed its database insert left the file on disk,
  unreferenced — an ID document nobody could reach and nobody would delete. Now removed.
- Three scripts each carried their own copy of the `.env.local` loader. One `scripts/env.mjs`.
- `sitemap.xml` and `robots.txt` were baking `SITE_URL` at build time, so a deploy that
  sets it only in the runtime environment advertised `localhost` to crawlers.

Not done, and why: nothing in this phase was skipped. What is left is listed in the
README's *Before launch* table — each item needs a credential, a cron entry or a
business decision rather than code.

---

## 6. Compliance and content — settle before launch

These are business decisions, not code, and the reference site shows what is expected
of a financial-consultation business in India:

1. **Consultancy, not lending.** Every page must say approval, rate and amount are the
   lender's decision. The FAQ answer already on the homepage covers this — keep it.
2. **Membership & service fees** must be stated in writing on their own page if a fee is
   charged for a service card, and a refund policy must match it.
3. **DPDP Act 2023:** consent text on every form, a stated retention period, and a
   deletion route. The cookie gate in Phase 6 is part of this.
4. **Real contact details.** The build uses placeholders — `+91 00000 00000`,
   `info@zatiyacorporation.in`, `[Add your registered office address here]`. Replace
   them all before the site goes public; grep for `00000` to find them.
5. **Third-party card name.** The reference has a "Groww India Service Card"; Groww is
   another company. This build ships a neutral **Premium Service Card** instead. Only
   name a partner once a written agreement exists.
6. **Logo.** The current mark is a typographic `Z` tile built in CSS. Replace it with the
   real logo as SVG when it is ready — one change in the `.brand` partial.

---

## 7. Risks

| Risk | Mitigation |
|---|---|
| Forms become a spam target | Per-IP rate limit and honeypot are in. Add Cloudflare Turnstile before launch, and move the limiter off in-memory storage when the app runs on more than one instance |
| PII in the database | Restrict the DB user to the app schema, encrypt backups, off-server retention |
| OTP interception or brute force | Codes are 6-digit, single-use, 10-minute, 5-attempt, HMAC'd at rest, and rate-limited per phone and per IP. SMS itself is not a secure channel — accept that, or add a second factor for high-value actions |
| Spreadsheet formula injection via an export | Export fields starting `=`, `+`, `-` or `@` are prefixed with an apostrophe, tested in `app.test.mjs` |
| A new admin action shipped without a permission check | Two unit tests parse `actions.js` and every admin page and fail if a `requireStaff` gate is missing or comes after a write |
| Uploaded file used as an attack | Type decided by magic bytes not the declared MIME; stored outside the web root under a random name, mode 0600; served `attachment` + `nosniff`. **Not yet virus-scanned** — add ClamAV or a scanning API before launch |
| Reference-number guessing | The tracking lookup needs reference **and** phone, returns a byte-identical 404 for "no such reference" and "wrong phone", and is rate-limited to 10 lookups per IP per 10 minutes |
| Notifications silently lost | Queued in Postgres before any send attempt, with `attempts` and `last_error` per row and a retry script. Add alerting on `status='failed'` before launch |
| Scope creep into a lending platform | Keep it consultation-only until the licensing position is clear |
| Design drift as pages are added | All new CSS reads `variables.css`; no hard-coded hex values. Contact details live only in `lib/site.js` |
