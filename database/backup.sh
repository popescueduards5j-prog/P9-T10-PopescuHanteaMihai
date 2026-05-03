#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
BACKUP_DIR="$ROOT_DIR/backups"
TIMESTAMP="$(date +"%Y%m%d-%H%M%S")"

mkdir -p "$BACKUP_DIR"

if [ -f "$ROOT_DIR/.env" ]; then
  # shellcheck disable=SC1091
  . "$ROOT_DIR/.env"
fi

: "${DB_NAME:=rentflow}"
: "${DB_USER:=postgres}"
: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=5432}"

pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" > "$BACKUP_DIR/rentflow-$TIMESTAMP.sql"
echo "Backup creat: $BACKUP_DIR/rentflow-$TIMESTAMP.sql"
