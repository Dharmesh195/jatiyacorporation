# Deploying Zatiya Corporation

Tested against Ubuntu 24.04 / Debian 13 with Node 20, PostgreSQL 17, nginx.
Replace `zatiyacorporation.in` with your domain throughout.

## Why a VPS and not Vercel

Three things in this app need a real server, so serverless hosting will not work without
rewriting them:

| Needs | Where | Why serverless breaks it |
|---|---|---|
| A persistent disk | `storage/documents` — member ID uploads, mode `0600` | Serverless filesystems are ephemeral; uploads would vanish between requests |
| Scheduled shell jobs | `scripts/backup.sh`, `retry-mail.mjs`, `check-notifications.mjs` | `pg_dump` + `tar` + 30-day pruning is not a serverless cron |
| One long-lived process | `lib/rateLimit.js` counts in memory | Per-instance counters multiply the limit by the instance count |

To move to Vercel later you would need S3-compatible object storage for uploads, a hosted
cron, and a Redis or Postgres counter for the limiter. Not required to launch.

Any VPS with 2 vCPU / 2 GB RAM / 40 GB disk is comfortable for this workload.

---

## 1. Server packages

```bash
sudo apt update
sudo apt install -y curl ca-certificates gnupg postgresql postgresql-client nginx \
                    certbot python3-certbot-nginx clamav-daemon clamav-freshclam rsync

# Node 20 (what the app is tested on)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # expect v20.x
```

## 2. Application user and directories

```bash
# No login shell: this account exists to run one service.
sudo adduser --system --group --home /srv/zatiya --shell /usr/sbin/nologin zatiya

sudo install -d -o zatiya -g zatiya -m 750 /srv/zatiya/app
# Uploads live OUTSIDE the release directory so a deploy can never delete them.
sudo install -d -o zatiya -g zatiya -m 700 /srv/zatiya/storage/documents
sudo install -d -o zatiya -g zatiya -m 700 /srv/zatiya/backups
sudo install -d -o zatiya -g zatiya -m 750 /var/log/zatiya
```

## 3. Database

The app connects over the Unix socket as its own user, so there is no password to leak
into the environment. `pg` does not infer the socket path the way `psql` does — the
`?host=` parameter is required.

```bash
sudo -u postgres createuser zatiya
sudo -u postgres createdb --owner=zatiya zatiya

# Confirm peer auth works before going further:
sudo -u zatiya psql -d zatiya -c 'select current_user, version();'
```

## 4. Get the code onto the server

From your machine (the app is not in git yet — `rsync` the directory, skipping build
output and secrets):

```bash
rsync -av --delete \
  --exclude node_modules --exclude .next --exclude .env.local \
  --exclude storage --exclude .git \
  ./ zatiya-server:/tmp/zatiya-release/

ssh zatiya-server 'sudo rsync -a --delete /tmp/zatiya-release/ /srv/zatiya/app/ && sudo chown -R zatiya:zatiya /srv/zatiya/app'
```

Once it is in git, replace the above with a clone and use `scripts/deploy.sh` (§9).

## 5. Environment

```bash
sudo -u zatiya tee /srv/zatiya/app/.env.local > /dev/null <<'ENV'
DATABASE_URL=postgresql:///zatiya?host=/var/run/postgresql
AUTH_SECRET=PASTE_GENERATED_SECRET_HERE
SITE_URL=https://zatiyacorporation.in

# Uploads fail closed when this is set and clamd is unreachable. That is deliberate.
CLAMD_HOST=127.0.0.1
CLAMD_PORT=3310

RESEND_API_KEY=re_xxxxxxxx
MAIL_FROM=Zatiya Corporation <noreply@zatiyacorporation.in>
TEAM_INBOX=team@zatiyacorporation.in

MSG91_AUTH_KEY=
MSG91_TEMPLATE_ID=
MSG91_SENDER_ID=

BACKUP_DIR=/srv/zatiya/backups
RETAIN_DAYS=30
ENV

sudo chmod 600 /srv/zatiya/app/.env.local

# Generate the secret and paste it in above:
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Point `storage` at the persistent directory so deploys cannot wipe uploads:

```bash
sudo -u zatiya ln -sfn /srv/zatiya/storage /srv/zatiya/app/storage
```

## 6. Install, migrate, build

`SITE_URL` must be set **during the build**. Page metadata and canonical URLs are baked
in at build time; only `sitemap.xml` and `robots.txt` read it at runtime.

```bash
cd /srv/zatiya/app

# --omit=dev skips puppeteer-core and axe-core, which are audit-only and ~200 MB.
sudo -u zatiya npm ci --omit=dev

sudo -u zatiya env $(grep -v '^#' .env.local | xargs) npm run db:setup
sudo -u zatiya env $(grep -v '^#' .env.local | xargs) npm run build
```

Create the first staff account — there is no self-signup:

```bash
sudo -u zatiya npm run staff:add -- --name "Your Name" --phone 9876543210 --role admin
```

## 7. systemd service

```bash
sudo tee /etc/systemd/system/zatiya.service > /dev/null <<'UNIT'
[Unit]
Description=Zatiya Corporation web app
After=network.target postgresql.service
Wants=postgresql.service

[Service]
Type=simple
User=zatiya
Group=zatiya
WorkingDirectory=/srv/zatiya/app
Environment=NODE_ENV=production
Environment=PORT=3000
EnvironmentFile=/srv/zatiya/app/.env.local
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5

# The service reads member PAN numbers and ID documents. Give it nothing it does not need.
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/srv/zatiya/storage /var/log/zatiya
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
RestrictRealtime=true
LockPersonality=true
MemoryDenyWriteExecute=false

StandardOutput=append:/var/log/zatiya/app.log
StandardError=append:/var/log/zatiya/app.log

[Install]
WantedBy=multi-user.target
UNIT

sudo systemctl daemon-reload
sudo systemctl enable --now zatiya
sudo systemctl status zatiya --no-pager
curl -sI http://127.0.0.1:3000/ | head -1   # expect HTTP/1.1 200 OK
```

`ProtectSystem=strict` makes the whole filesystem read-only except `ReadWritePaths`, so
`.next` must already be built — the service cannot write it.

## 8. nginx and TLS

```bash
sudo tee /etc/nginx/sites-available/zatiya > /dev/null <<'NGINX'
server {
    listen 80;
    listen [::]:80;
    server_name zatiyacorporation.in www.zatiyacorporation.in;

    # Uploads are capped at 5 MB in the app (lib/documentTypes.js). Give nginx a little
    # headroom so the app returns its own 422 instead of nginx returning a bare 413.
    client_max_body_size 6m;

    # lib/clientIp.js trusts the first x-forwarded-for entry for rate limiting, so this
    # header must be set here and nginx must be the only thing the app listens behind.
    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $remote_addr;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
        proxy_read_timeout 60s;
    }

    # Immutable build assets; everything else is left to the app's own headers.
    location /_next/static/ {
        proxy_pass http://127.0.0.1:3000;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/zatiya /etc/nginx/sites-enabled/zatiya
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# TLS. HSTS is already sent by the app, so do not add a second one here.
sudo certbot --nginx -d zatiyacorporation.in -d www.zatiyacorporation.in --redirect
```

Note `X-Forwarded-For $remote_addr`, not `$proxy_add_x_forwarded_for`: the app reads the
first entry, and appending means a client can inject its own and defeat the rate limiter.

## 9. Scheduled jobs

```bash
sudo -u zatiya crontab -e
```

```cron
# Re-send notifications that failed or never went out.
*/15 * * * *  cd /srv/zatiya/app && npm run mail:retry >> /var/log/zatiya/mail.log 2>&1

# Alert when deliveries are stuck. Replace the mail command with your alerting.
*/15 * * * *  cd /srv/zatiya/app && npm run check:notifications >> /var/log/zatiya/notify.log 2>&1 || echo "Zatiya notifications are failing" | mail -s "Zatiya alert" ops@zatiyacorporation.in

# Nightly backup, 02:15 UTC. REMOTE must be set for this to be a real backup.
15 2 * * *    cd /srv/zatiya/app && ./scripts/backup.sh >> /var/log/zatiya/backup.log 2>&1

# Monthly restore test — a backup you have never restored is a guess.
30 3 1 * *    cd /srv/zatiya/app && ./scripts/restore-check.sh >> /var/log/zatiya/restore.log 2>&1
```

`BACKUP_DIR` is on the same disk as the database until you set `REMOTE` in `.env.local`:

```
REMOTE=backups@offsite.example.com:/srv/zatiya
```

Log rotation:

```bash
sudo tee /etc/logrotate.d/zatiya > /dev/null <<'ROT'
/var/log/zatiya/*.log {
    weekly
    rotate 8
    compress
    missingok
    notifempty
    copytruncate
    su zatiya zatiya
}
ROT
```

## 10. Virus scanning

```bash
sudo systemctl enable --now clamav-freshclam clamav-daemon
# Let it listen on TCP, which is what lib/documents.js speaks.
sudo sed -i 's/^#\?TCPSocket .*/TCPSocket 3310/' /etc/clamav/clamd.conf
sudo sed -i 's/^#\?TCPAddr .*/TCPAddr 127.0.0.1/' /etc/clamav/clamd.conf
sudo systemctl restart clamav-daemon

# First signature download takes a few minutes; the daemon will not answer until it ends.
sudo systemctl status clamav-daemon --no-pager
```

With `CLAMD_HOST` set, uploads **fail closed**: if clamd stops answering, every upload is
refused. That is intentional, but it means clamd is now a hard dependency of the upload
page — watch it.

## 11. Deploys after the first

`scripts/deploy.sh` builds into a scratch directory, swaps it in only if the build
succeeds, restarts the service, waits for it to answer, and rolls back to the previous
build if it does not. The live site keeps serving the old build throughout.

It restarts the service, so the app user needs exactly that one privilege — nothing more:

```bash
sudo tee /etc/sudoers.d/zatiya-deploy > /dev/null <<'SUDO'
zatiya ALL=(root) NOPASSWD: /usr/bin/systemctl restart zatiya
SUDO
sudo chmod 440 /etc/sudoers.d/zatiya-deploy
sudo visudo -c   # must report "parsed OK"
```

Then:

```bash
sudo -u zatiya /srv/zatiya/app/scripts/deploy.sh
```

To roll back by hand if something slips through:

```bash
cd /srv/zatiya/app && rm -rf .next && mv .next.old .next && sudo systemctl restart zatiya
```

## 12. Verify a live deployment

```bash
curl -sI https://zatiyacorporation.in/ | head -1                      # 200
curl -s  https://zatiyacorporation.in/robots.txt                      # your domain, not localhost
curl -s  https://zatiyacorporation.in/sitemap.xml | grep -c '<loc>'   # 12
curl -sI https://zatiyacorporation.in/ | grep -i strict-transport     # HSTS present
curl -sI https://zatiyacorporation.in/admin | grep -i location        # 307 to /admin/login
curl -sI https://zatiyacorporation.in/storage/documents/ | head -1    # 404 — never served
```

Then work through the *Before launch* table in the README. The site runs without those
items; it should not go live without them.
