#!/bin/sh
# Dumps the database named by DATABASE_URL to ./backups/<timestamp>.sql(.gz).
# Usage: DATABASE_URL=postgres://... ./scripts/backup-db.sh
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"

BACKUP_DIR="${BACKUP_DIR:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

if command -v pg_dump >/dev/null 2>&1; then
  if [ "${COMPRESS:-1}" = "1" ] && command -v gzip >/dev/null 2>&1; then
    pg_dump "$DATABASE_URL" --no-owner --no-privileges | gzip > "$BACKUP_DIR/db-$STAMP.sql.gz"
  else
    pg_dump "$DATABASE_URL" --no-owner --no-privileges > "$BACKUP_DIR/db-$STAMP.sql"
  fi
  echo "Backup written to $BACKUP_DIR/db-$STAMP.sql*"
else
  echo "pg_dump not found. Run inside the postgres container instead:" >&2
  echo "  docker compose exec -T postgres pg_dump -U realestate realestate > $BACKUP_DIR/db-$STAMP.sql" >&2
  exit 1
fi
