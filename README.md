# Amazapp — Birth Documentation PWA

A local-first birth-event documentation PWA for home/community birth workflows. It records events, timers, FHT cycles, PPH documentation, contractions, and exports without clinical recommendations or diagnosis. IndexedDB is the field source of truth and an Azure Functions API syncs idempotent operations to Azure SQL.

## Local development

1. Use Node.js 22.
2. Run `npm ci --legacy-peer-deps`.
3. Copy `apps/field-pwa/.env.example` to `.env.local` and configure Microsoft Entra External ID values, or leave it unset for local-only entry.
4. Run `npm run dev -w @amazapp/field-pwa`.

## Quality commands

- `npm run build`
- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run test:e2e`

## Azure deployment

The pipeline deploys `development` to `amazdev` and `main` to `amaz` in subscription `6d48a159-84f5-4014-a5d5-f9e68ccd8eed`, region `westus3`. Read `.github/DEPLOYMENT.md` before the first run. Identity and state bootstrap are intentionally one-time administrative steps; application infrastructure and deployment are automated afterward.

See `ARCHITECTURE.md`, `appidea.txt`, and `design/DESIGN_SYSTEM.md` for requirements and safety constraints.
