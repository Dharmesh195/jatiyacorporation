#!/usr/bin/env bash
# Deploy a new release in place. Run as the zatiya user from /srv/zatiya/app:
#   sudo -u zatiya /srv/zatiya/app/scripts/deploy.sh
#
# Keeps the previous .next so a failed build cannot take the site down: the running
# service keeps serving the old build until the new one is proven to compile.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.local ] || { echo "no .env.local — refusing to deploy" >&2; exit 1; }
set -a; . ./.env.local; set +a
: "${SITE_URL:?SITE_URL must be set at build time or canonical URLs will say localhost}"

if [ -d .git ]; then
  echo "== pulling"
  git pull --ff-only
fi

echo "== installing (production dependencies only)"
npm ci --omit=dev

echo "== applying schema (idempotent)"
npm run db:setup

echo "== building into .next.new"
rm -rf .next.new
# Build to a scratch directory, so the live .next is untouched until this succeeds.
NEXT_DIST_DIR=.next.new npm run build

echo "== swapping build"
rm -rf .next.old
[ -d .next ] && mv .next .next.old
mv .next.new .next

echo "== restarting"
sudo systemctl restart zatiya

# Give it a moment, then prove it actually came up before declaring success.
for i in $(seq 1 20); do
  if curl -fsS -o /dev/null "http://127.0.0.1:${PORT:-3000}/"; then
    echo "== deployed: $(curl -sI "http://127.0.0.1:${PORT:-3000}/" | head -1)"
    rm -rf .next.old
    exit 0
  fi
  sleep 1
done

echo "FAILED: the app did not answer after restart — rolling back" >&2
rm -rf .next
[ -d .next.old ] && mv .next.old .next
sudo systemctl restart zatiya
exit 1
