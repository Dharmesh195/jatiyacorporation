#!/usr/bin/env bash
# Brings jatiyacorporate.jigsarch.com live. Safe to re-run.
#   ./go-live.sh            build + start + schema
#   ./go-live.sh --nginx    also install nginx vhost + TLS (needs sudo, run once)
set -euo pipefail
cd "$(dirname "$0")"

DOMAIN=jatiyacorporate.jigsarch.com

# --- 1. secrets ------------------------------------------------------------
if [ ! -f .env ]; then
  cp .env.docker.example .env
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env
  sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=')|" .env
  chmod 600 .env
  echo "created .env with fresh secrets — add RESEND_API_KEY and MSG91_* later"
fi
grep -q '^AUTH_SECRET=.\+' .env || { echo "AUTH_SECRET is empty in .env" >&2; exit 1; }

# --- 2. build + start ------------------------------------------------------
docker compose build
docker compose up -d
docker compose exec -T db sh -c 'until pg_isready -U zatiya -q; do sleep 1; done'

# --- 3. schema (idempotent) ------------------------------------------------
docker compose exec -T app sh -c 'psql "$DATABASE_URL" -q -f db/schema.sql'

# --- 4. wait for the app ---------------------------------------------------
for i in $(seq 1 30); do
  curl -fsS -o /dev/null http://127.0.0.1:3000/ && break
  [ "$i" = 30 ] && { docker compose logs app --tail 30; echo "app did not start" >&2; exit 1; }
  sleep 2
done

# --- 5. nginx + TLS (once) -------------------------------------------------
if [ "${1:-}" = "--nginx" ]; then
  sudo tee /etc/nginx/sites-available/$DOMAIN > /dev/null <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 6m;
    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host              \$host;
        proxy_set_header   X-Real-IP         \$remote_addr;
        proxy_set_header   X-Forwarded-For   \$remote_addr;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_set_header   Upgrade           \$http_upgrade;
        proxy_set_header   Connection        "upgrade";
    }
}
NGINX
  sudo ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/$DOMAIN
  sudo nginx -t && sudo systemctl reload nginx
  sudo certbot --nginx -d $DOMAIN --redirect --non-interactive --agree-tos \
       -m "${CERTBOT_EMAIL:-admin@jigsarch.com}"
fi

# --- 6. cron (once) --------------------------------------------------------
CRON_TAG="# jatiya"
if ! crontab -l 2>/dev/null | grep -q "$CRON_TAG"; then
  # || true: on a fresh server there is no crontab yet, and set -e would kill this
  # subshell before the echoes, piping an empty crontab over the top.
  ( crontab -l 2>/dev/null || true
    echo "$CRON_TAG"
    echo "*/15 * * * * cd $PWD && docker compose exec -T app node scripts/retry-mail.mjs >> /var/log/jatiya-mail.log 2>&1"
    echo "*/15 * * * * cd $PWD && docker compose exec -T app node scripts/check-notifications.mjs >> /var/log/jatiya-notify.log 2>&1"
    echo "15 2 * * *   cd $PWD && docker compose exec -T app bash scripts/backup.sh >> /var/log/jatiya-backup.log 2>&1"
    echo "30 3 1 * *   cd $PWD && docker compose exec -T app bash scripts/restore-check.sh >> /var/log/jatiya-restore.log 2>&1"
  ) | crontab -
  echo "cron installed"
fi

echo
docker compose ps --format 'table {{.Service}}\t{{.Status}}'
echo
echo "local:  $(curl -sI http://127.0.0.1:3000/ | head -1)"
echo "live:   https://$DOMAIN"
echo
echo "Create your admin login:"
echo "  docker compose exec app node scripts/add-staff.mjs --name 'Your Name' --phone 9876543210 --role admin"
