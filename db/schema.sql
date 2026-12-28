-- Zatiya Corporation — schema. Idempotent: safe to re-run.

-- Human-facing reference numbers. A sequence default means the database guarantees
-- uniqueness, so the app never has to generate-and-retry.
CREATE SEQUENCE IF NOT EXISTS application_ref_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS support_ref_seq     START 1001;

CREATE TABLE IF NOT EXISTS members (
  id          bigserial PRIMARY KEY,
  name        text        NOT NULL,
  phone       text        NOT NULL UNIQUE,
  email       text,
  kyc_status  text        NOT NULL DEFAULT 'pending'
              CHECK (kyc_status IN ('pending','submitted','verified','rejected')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS applications (
  id             bigserial PRIMARY KEY,
  reference      text        NOT NULL UNIQUE
                 DEFAULT ('ZC-' || lpad(nextval('application_ref_seq')::text, 6, '0')),
  member_id      bigint      REFERENCES members(id) ON DELETE SET NULL,
  type           text        NOT NULL CHECK (type IN ('personal','business')),
  full_name      text        NOT NULL,
  phone          text        NOT NULL,
  email          text,
  state          text        NOT NULL,
  city           text        NOT NULL,
  amount         bigint      NOT NULL CHECK (amount > 0),
  purpose        text        NOT NULL,
  monthly_income bigint      CHECK (monthly_income IS NULL OR monthly_income >= 0),
  business_name  text,
  gstin          text,
  notes          text,
  status         text        NOT NULL DEFAULT 'new'
                 CHECK (status IN ('new','in_review','contacted','guidance_sent','closed','rejected')),
  assigned_to    text,
  source_ip      inet,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  -- A business application must name the business.
  CONSTRAINT business_needs_name CHECK (type <> 'business' OR business_name IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS applications_phone_idx   ON applications (phone);
CREATE INDEX IF NOT EXISTS applications_status_idx  ON applications (status, created_at DESC);
CREATE INDEX IF NOT EXISTS applications_created_idx ON applications (created_at DESC);

CREATE TABLE IF NOT EXISTS service_cards (
  id         bigserial PRIMARY KEY,
  member_id  bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind       text        NOT NULL CHECK (kind IN ('personal','business','premium')),
  card_no    text        NOT NULL UNIQUE,
  issued_on  date        NOT NULL DEFAULT CURRENT_DATE,
  valid_till date        NOT NULL,
  status     text        NOT NULL DEFAULT 'active'
             CHECK (status IN ('active','expired','suspended')),
  CONSTRAINT valid_period CHECK (valid_till > issued_on)
);

CREATE TABLE IF NOT EXISTS support_requests (
  id         bigserial PRIMARY KEY,
  reference  text        NOT NULL UNIQUE
             DEFAULT ('ZR-' || lpad(nextval('support_ref_seq')::text, 6, '0')),
  member_id  bigint      REFERENCES members(id) ON DELETE SET NULL,
  name       text        NOT NULL,
  phone      text        NOT NULL,
  email      text,
  category   text        NOT NULL,
  subject    text        NOT NULL,
  body       text        NOT NULL,
  status     text        NOT NULL DEFAULT 'open'
             CHECK (status IN ('open','in_progress','waiting','resolved','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_requests_phone_idx ON support_requests (phone);

CREATE TABLE IF NOT EXISTS audit_log (
  id           bigserial PRIMARY KEY,
  actor        text        NOT NULL,
  action       text        NOT NULL,
  subject_type text        NOT NULL,
  subject_id   bigint,
  meta         jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Keep updated_at honest without touching every UPDATE statement.
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS applications_touch ON applications;
CREATE TRIGGER applications_touch BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------------------------------------------------------------------------
-- Phase 4: outbound notifications
-- ---------------------------------------------------------------------------

-- A durable queue, not a log: a row is written before the send is attempted, so a mail
-- outage leaves something to retry rather than losing the notification.
CREATE TABLE IF NOT EXISTS notifications (
  id          bigserial PRIMARY KEY,
  channel     text        NOT NULL DEFAULT 'email' CHECK (channel IN ('email','sms')),
  recipient   text        NOT NULL,
  subject     text        NOT NULL,
  body        text        NOT NULL,
  about_type  text,
  about_id    bigint,
  status      text        NOT NULL DEFAULT 'queued'
              CHECK (status IN ('queued','sent','failed','skipped')),
  attempts    int         NOT NULL DEFAULT 0,
  last_error  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  sent_at     timestamptz
);

CREATE INDEX IF NOT EXISTS notifications_pending_idx
  ON notifications (status, created_at) WHERE status IN ('queued','failed');

-- Categories were free text in the first cut; constrain them now that the form sets them.
ALTER TABLE support_requests DROP CONSTRAINT IF EXISTS support_requests_category_check;
ALTER TABLE support_requests ADD CONSTRAINT support_requests_category_check
  CHECK (category IN ('application','service-card','payment','document','complaint','other'));

-- ---------------------------------------------------------------------------
-- Phase 3: important updates (the editor lands in Phase 6)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS updates (
  id           bigserial PRIMARY KEY,
  slug         text        NOT NULL UNIQUE,
  title        text        NOT NULL,
  summary      text,
  body         text        NOT NULL,
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS updates_published_idx
  ON updates (published_at DESC) WHERE published_at IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Phase 5: member authentication, sessions and documents
-- ---------------------------------------------------------------------------

-- One-time codes. The code itself is never stored — only an HMAC of it, so a database
-- leak alone cannot be brute-forced back to a 6-digit code without the server secret.
CREATE TABLE IF NOT EXISTS otp_codes (
  id         bigserial PRIMARY KEY,
  phone      text        NOT NULL,
  code_hash  text        NOT NULL,
  attempts   int         NOT NULL DEFAULT 0,
  consumed_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS otp_codes_lookup_idx ON otp_codes (phone, created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  id          bigserial PRIMARY KEY,
  token_hash  text        NOT NULL UNIQUE,
  member_id   bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  user_agent  text,
  ip          inet,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_member_idx ON sessions (member_id);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions (expires_at);

-- Uploaded files live outside the web root; this table is the only way to reach one,
-- and every read checks member_id first.
CREATE TABLE IF NOT EXISTS documents (
  id            bigserial PRIMARY KEY,
  member_id     bigint      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  application_id bigint     REFERENCES applications(id) ON DELETE SET NULL,
  kind          text        NOT NULL CHECK (kind IN ('identity','address','income','business','bank','other')),
  original_name text        NOT NULL,
  stored_name   text        NOT NULL UNIQUE,
  mime_type     text        NOT NULL,
  size_bytes    bigint      NOT NULL CHECK (size_bytes > 0),
  verified_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_member_idx ON documents (member_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Phase 6: staff, admin sessions, request replies
-- ---------------------------------------------------------------------------

-- Staff are a separate trust domain from members. Separate table, separate session
-- store, separate cookie — so a member session can never satisfy a staff check.
-- There is no self-signup: accounts are created with `npm run staff:add`.
CREATE TABLE IF NOT EXISTS staff (
  id          bigserial PRIMARY KEY,
  name        text        NOT NULL,
  phone       text        NOT NULL UNIQUE,
  email       text,
  role        text        NOT NULL CHECK (role IN ('admin','consultant','support')),
  active      boolean     NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

CREATE TABLE IF NOT EXISTS staff_sessions (
  id           bigserial PRIMARY KEY,
  token_hash   text        NOT NULL UNIQUE,
  staff_id     bigint      NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  user_agent   text,
  ip           inet,
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS staff_sessions_staff_idx  ON staff_sessions (staff_id);
CREATE INDEX IF NOT EXISTS staff_sessions_expiry_idx ON staff_sessions (expires_at);

-- Replies on a support request. `author_staff_id` null means the customer wrote it.
CREATE TABLE IF NOT EXISTS request_messages (
  id              bigserial PRIMARY KEY,
  request_id      bigint      NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  author_staff_id bigint      REFERENCES staff(id) ON DELETE SET NULL,
  author_label    text        NOT NULL,
  body            text        NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS request_messages_request_idx ON request_messages (request_id, created_at);

-- Staff assignment on applications was free text; point it at the staff table instead.
ALTER TABLE applications ADD COLUMN IF NOT EXISTS assigned_staff_id bigint
  REFERENCES staff(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS applications_assigned_idx ON applications (assigned_staff_id);
