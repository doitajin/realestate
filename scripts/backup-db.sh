#!/usr/bin/env bash
# Compressed Postgres backup of the realestate database.
#
# Usage:
#   DATABASE_URL=postgres://user:pass@host:5432/realestate ./scripts/backup-db.sh
#
# Writes backups/realestate-<timestamp>.dump (pg_dump custom format).
#
# If a local `pg_dump` is not installed (common on Windows/macOS dev machines),
# the script prints the exact `docker exec` command to run the dump inside the
# postgres container instead.

set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is required. Example:"
  echo "  DATABASE_URL=postgres://user:pass@127.0.0.1:5432/realestate $0"
  exit 1
fi

# Parse the connection string (postgres://user:pass@host:port/db)
URL="${DATABASE_URL#postgres://}"
DB_USER="${URL%%:*}"
rest="${URL#*:*@}"
DB_HOST="${rest%%/*}"
DB_NAME="${rest#*/}"
DB_PORT="${DB_HOST#*:}"
DB_HOST="${DB_HOST%%:*}"
DB_PORT="${DB_PORT:-5432}"

OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/backups"
mkdir -p "$OUT_DIR"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
OUT_FILE="$OUT_DIR/realestate-$STAMP.dump"

if command -v pg_dump >/dev/null 2>&1; then
  echo "Dumping $DB_NAME@$DB_HOST:$DB_PORT -> $OUT_FILE"
  pg_dump --format=custom --no-owner \
    --host="$DB_HOST" --port="$DB_PORT" --username="$DB_USER" \
    --file="$OUT_FILE" "$DB_NAME"
  echo "OK: $OUT_FILE"
  ls -lh "$OUT_FILE"
else
  CONTAINER_DEFAULT="realestate-postgres-1"
  echo "No local pg_dump found. Run the dump inside the postgres container:"
  echo
  echo "  docker exec -t \${CONTAINER:-$CONTAINER_DEFAULT} pg_dump -U $DB_USER -Fc $DB_NAME > $OUT_FILE"
  echo
  echo "(or set CONTAINER=<name> when using docker compose with a different project name)"
  exit 2
fi
