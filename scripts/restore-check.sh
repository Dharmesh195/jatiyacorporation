#!/usr/bin/env bash
# Restores the newest dump into a throwaway database and counts the rows. A backup you
# have never restored is a guess. Run this monthly.
#
#   ./scripts/restore-check.sh [/path/to/dump.sql.gz]
set -euo pipefail

DUMP="${1:-$(ls -t "${BACKUP_DIR:-/var/backups/zatiya}"/zatiya-db-*.sql.gz 2>/dev/null | head -1)}"
: "${DUMP:?no dump found — pass one as an argument}"
TEST_DB="zatiya_restore_check_$$"

echo "restoring $DUMP into $TEST_DB"
createdb "$TEST_DB"
trap 'dropdb --if-exists "$TEST_DB"' EXIT

gzip -dc "$DUMP" | psql -q -v ON_ERROR_STOP=1 -d "$TEST_DB" > /dev/null

psql -d "$TEST_DB" -t -A -F' ' -c "
  SELECT 'members', count(*) FROM members
  UNION ALL SELECT 'applications', count(*) FROM applications
  UNION ALL SELECT 'support_requests', count(*) FROM support_requests
  UNION ALL SELECT 'documents', count(*) FROM documents
  UNION ALL SELECT 'staff', count(*) FROM staff
  UNION ALL SELECT 'audit_log', count(*) FROM audit_log;"

echo "restore OK"
