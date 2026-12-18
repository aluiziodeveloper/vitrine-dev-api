#!/bin/sh
# Backs up the production database into backups/, in the custom format of pg_dump,
# and keeps only the newest ones (7, or KEEP).
#   sh scripts/backup.sh        (from the folder of the API)
#   KEEP=30 sh scripts/backup.sh
set -eu

keep="${KEEP:-7}"
compose="docker compose -f compose.prod.yaml --env-file .env.production"
file="backups/vitrine-$(date +%Y%m%d-%H%M%S).dump"
mkdir -p backups
# The backup holds the data of the visitors and the hash of the password of the owner: only you read it.
umask 077

# -T: no terminal in between, or the bytes of the dump would be changed on the way.
# .partial until pg_dump ends well: a failed backup never looks like a good one.
$compose exec -T db \
  pg_dump --username=vitrine --dbname=vitrine --format=custom > "$file.partial"

# A file pg_restore cannot read is not a backup: it never takes the place of a good one.
if ! $compose exec -T db pg_restore --list < "$file.partial" > /dev/null; then
  echo "backup unreadable, kept as $file.partial" >&2
  exit 1
fi
mv "$file.partial" "$file"
echo "$file"

# The newest $keep stay; the older ones go.
ls -1t backups/vitrine-*.dump | tail -n "+$((keep + 1))" | while read -r old; do
  rm -- "$old"
  echo "removed $old"
done
