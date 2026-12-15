#!/bin/sh
# Backs up the production database into backups/, in the custom format of pg_dump.
#   sh scripts/backup.sh        (from the folder of the API)
set -eu

file="backups/vitrine-$(date +%Y%m%d-%H%M%S).dump"
mkdir -p backups
# The backup holds the data of the visitors and the hash of the password of the owner: only you read it.
umask 077

# -T: no terminal in between, or the bytes of the dump would be changed on the way.
# .partial until pg_dump ends well: a failed backup never looks like a good one.
docker compose -f compose.prod.yaml --env-file .env.production exec -T db \
  pg_dump --username=vitrine --dbname=vitrine --format=custom > "$file.partial"
mv "$file.partial" "$file"
echo "$file"
