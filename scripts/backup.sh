#!/usr/bin/env bash
# Nightly backup: database dump + uploaded documents, then prune anything older than
# RETAIN_DAYS. Run from cron as the app user:
#
#   15 2 * * *  cd /srv/zatiya && ./scripts/backup.sh >> /var/log/zatiya-backup.log 2>&1
#
# BACKUP_DIR must be off-server (an NFS/SSHFS mount, or set REMOTE to rsync it away).
# A backup on the same disk as the database is not a backup.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/zatiya}"
RETAIN_DAYS="${RETAIN_DAYS:-30}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

# .env.local is the only place DATABASE_URL lives; cron has none of the app's env.
if [ -f .env.local ]; then
  set -a; . ./.env.local; set +a
fi
: "${DATABASE_URL:?DATABASE_URL is not set — check .env.local}"

mkdir -p "$BACKUP_DIR"
# Backups contain every member's PAN, phone and uploaded ID. Directory and files are
# owner-only; anything looser is a breach waiting to be found.
chmod 700 "$BACKUP_DIR"

DB_FILE="$BACKUP_DIR/zatiya-db-$STAMP.sql.gz"
DOC_FILE="$BACKUP_DIR/zatiya-docs-$STAMP.tar.gz"

echo "[$(date -u +%FT%TZ)] dumping database"
# --clean --if-exists so the dump restores over an existing database without hand-editing.
pg_dump --no-owner --no-privileges --clean --if-exists "$DATABASE_URL" | gzip -9 > "$DB_FILE.part"
mv "$DB_FILE.part" "$DB_FILE"      # atomic: a half-written dump never looks complete
chmod 600 "$DB_FILE"

if [ -d storage/documents ] && [ -n "$(ls -A storage/documents 2>/dev/null)" ]; then
  echo "[$(date -u +%FT%TZ)] archiving uploaded documents"
  tar -czf "$DOC_FILE.part" -C storage documents
  mv "$DOC_FILE.part" "$DOC_FILE"
  chmod 600 "$DOC_FILE"
else
  echo "[$(date -u +%FT%TZ)] no uploaded documents to archive"
fi

# Verify the dump is readable before it counts as a backup, and before pruning old ones.
if ! gzip -t "$DB_FILE"; then
  echo "[$(date -u +%FT%TZ)] FAILED: $DB_FILE is corrupt — keeping older backups" >&2
  exit 1
fi
SIZE=$(wc -c < "$DB_FILE")
if [ "$SIZE" -lt 1024 ]; then
  echo "[$(date -u +%FT%TZ)] FAILED: dump is only ${SIZE} bytes — keeping older backups" >&2
  exit 1
fi

if [ -n "${REMOTE:-}" ]; then
  echo "[$(date -u +%FT%TZ)] copying to $REMOTE"
  rsync -a --chmod=F600 "$DB_FILE" ${DOC_FILE:+"$DOC_FILE"} "$REMOTE/"
fi

# Prune only after a verified new backup exists, so a run of failures never empties the
# directory. -mtime +N is whole days, which is why retention is a day coarse.
echo "[$(date -u +%FT%TZ)] pruning backups older than $RETAIN_DAYS days"
find "$BACKUP_DIR" -maxdepth 1 -name 'zatiya-*' -type f -mtime "+$RETAIN_DAYS" -print -delete

echo "[$(date -u +%FT%TZ)] done: $(basename "$DB_FILE") ($(du -h "$DB_FILE" | cut -f1))"
