#!/bin/sh
# Restores a backup of backups/ over the production database.
#   sh scripts/restore.sh backups/vitrine-<date>.dump        (from the folder of the API)
set -eu

file="${1:?say which backup: sh scripts/restore.sh backups/vitrine-<date>.dump}"
test -f "$file" || { echo "no such backup: $file" >&2; exit 1; }

compose() {
  docker compose -f compose.prod.yaml --env-file .env.production "$@"
}

# Nobody writes while the data comes back, and the API starts again whatever
# happens: on an error, the transaction leaves the data as it was.
compose stop api
trap 'compose start api' EXIT
# --clean drops each object before creating it again; --single-transaction makes
# it all or nothing: on an error, the database stays as it was.
compose exec -T db pg_restore --username=vitrine --dbname=vitrine \
  --clean --if-exists --single-transaction --exit-on-error < "$file"
