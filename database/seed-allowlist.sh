#!/usr/bin/env bash
set -euo pipefail
: "${ALLOWED_EMAILS:?required}"
IFS=',' read -ra emails <<< "$ALLOWED_EMAILS"
for email in "${emails[@]}"; do
  escaped=${email//\'/\'\'}
  sqlcmd -S "tcp:${SQL_SERVER_FQDN},1433" -d "$SQL_DATABASE" -U "$SQL_USERNAME" -P "$SQL_PASSWORD" -b -C -Q "IF EXISTS (SELECT 1 FROM dbo.accounts WHERE email='${escaped}') UPDATE dbo.accounts SET is_allowed=1,updated_at=sysutcdatetime() WHERE email='${escaped}';"
done
