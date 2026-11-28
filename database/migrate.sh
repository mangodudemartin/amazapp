#!/usr/bin/env bash
set -euo pipefail
: "${SQL_SERVER_FQDN:?required}"
: "${SQL_DATABASE:?required}"
: "${SQL_USERNAME:?required}"
: "${SQL_PASSWORD:?required}"
for file in "$(dirname "$0")"/[0-9][0-9][0-9]_*.sql; do
  echo "Applying $file"
  sqlcmd -S "tcp:${SQL_SERVER_FQDN},1433" -d "$SQL_DATABASE" -U "$SQL_USERNAME" -P "$SQL_PASSWORD" -l 60 -b -C -i "$file"
done
