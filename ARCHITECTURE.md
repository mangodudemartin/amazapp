# Birth Documentation App — Technical Architecture

**Status:** Proposed production architecture  
**Last updated:** 2026-11-28  
**Audience:** AI coding agents and engineers implementing the field data-collection PWA, backend API, and tests

## 1. Purpose

Build the production version of the browser-first birth-event documentation app described by `appidea.txt`, `design/DESIGN_SYSTEM.md`, and `design/mockups/redesign.html`.

This is a **documentation-only, local-first field application**. It must capture events quickly, preserve them on the device, and synchronize a secure copy to a cloud backend. It must not diagnose, recommend treatment, classify clinical states, calculate treatment thresholds, or enforce a clinical protocol.

The architecture is intentionally ready for a separate future management application, but that application is not part of this build.

All production hosting, data flow, identity integration, database storage, monitoring, and operational delivery targets are hosted or orchestrated in Microsoft Azure. The initial deployment favors Azure Free-tier services and a single-region design, while identifying the paid upgrade points required for an SLA-backed launch.

## 2. Authoritative sources and precedence

Use this precedence when sources appear to disagree:

1. Explicit answers in the interview record in this document.
2. `appidea.txt` for approved product behavior.
3. `AGENTS.md` for implementation and safety guardrails.
4. `design/DESIGN_SYSTEM.md` and `design/mockups/redesign.html` for interaction and visual behavior.
5. This architecture document for technical decisions.

The cloud synchronization decision in section 7 is a deliberate, user-approved exception to the prototype-only “no backend” constraint in older requirements. Do not treat cloud sync as medical decision support or EHR integration.

`design/mockups/OLD/` is historical material and must not be used as a production source.

## 3. Confirmed architectural decisions

| Area | Decision |
|---|---|
| Primary runtime | Installable browser PWA with responsive phone-first UI |
| Session identity | Anonymous generated session ID and local start time; optional non-identifying label |
| Active sessions | One active session on one device at a time; retained sessions remain reopenable |
| Persistence | IndexedDB is required and is the field app's source of truth |
| Cloud protection | Local records synchronize to an authenticated, durable backend |
| Authentication | Google OAuth sign-in; backend allowlist determines which accounts may enter |
| Sync contract | At-least-once, operation-ID-deduplicated uploads with visible local/synced state |
| Timers | All supported timers may be active concurrently; displayed elapsed time derives from timestamps |
| IndexedDB failure | Keep the entry in a volatile pending buffer, show a prominent unsaved warning, retry, and never falsely claim durable save |
| Corrections | Timestamp and structured values are correctable; permanent removal is allowed; final replacement values are used everywhere |
| Correction history | No prior values or visible/hidden product audit history; cloud data uses current values only |
| Export primary path | Native share/copy/download of detailed text first; local PDF and print available on request |
| Browser support | Current and previous major iOS Safari and Android Chrome; current Firefox and Edge desktop |
| Native wrapper | Not in initial production scope |
| EHR integration | Not in initial scope |
| Clinical interpretation | Explicitly excluded |

### Azure deployment decisions

| Area | Confirmed Azure decision |
|---|---|
| Azure landing zone | One U.S. Azure region with platform-backed recovery; multi-region active/active is out of initial scope |
| PWA hosting | Azure Static Web Apps managed tier, starting on Free where supported |
| API | Static Web Apps managed Azure Functions over same-origin `/api` routes |
| Identity | Microsoft Entra External ID with Google federation; API-side allowlist remains authoritative |
| Database | Azure SQL Database free offer, with `AutoPause`; fallback to the smallest suitable paid Azure SQL single database |
| Secrets | No client or database secret is embedded in the PWA; store launch-time deployment settings in Static Web Apps encrypted application settings |
| Observability | Azure Monitor/Application Insights with controlled sampling, short retention, and no record payload logging |
| Infrastructure as code | Bicep deployed through GitHub Actions using Azure OIDC/federated credentials |
| Delivery source | GitHub is the source/build repository; no application hosting, user data flow, or database operation occurs there |
| Messaging | No Service Bus, queues, Redis, or asynchronous pipeline in the initial design |

**Upgrade boundary:** Static Web Apps Free, managed Functions, and Azure SQL Free have service and feature limitations, and Azure SQL Free has no SLA. They are the preferred development/prototype and lowest-cost launch baseline, not a representation of guaranteed production availability. Before live clinical documentation is accepted at production scale, review an upgrade to Static Web Apps Standard, a separately hosted Functions app with managed identity and Key Vault references, and an SLA-backed Azure SQL tier if the limitations do not meet the approved service objectives.

## 4. Architecture principles

1. **Capture before side effects.** Capture `Date.now()` and a new client-generated ID synchronously on each button press, before speech, vibration, navigation, or network work.
2. **Acknowledge truthfully.** A control must distinguish captured-but-not-durable, locally durable, syncing, and cloud-confirmed states.
3. **Local-first, cloud-protected.** A network outage must not prevent data entry. IndexedDB retains every session until browser limitations intervene; the backend provides the durable managed copy.
4. **One domain contract.** UI, IndexedDB, sync, corrections, calculations, and exports use the same typed record shapes.
5. **Time is data.** Timers never depend on interval tick counts. They derive elapsed values from persisted wall-clock timestamps plus visibility-aware redraws.
6. **Replacement, not history.** Correcting an item replaces its stored current value. Deletion removes the item. No old value is retained by the application schema or exported.
7. **Capability fallbacks are explicit.** Speech, haptics, sharing, calling, periodic background sync, and persistent storage are optional and always feature-detected.
8. **Documentation only.** Do not add scores, thresholds, diagnoses, recommendations, prompts, or treatment guidance.
9. **No hidden data loss.** Pending local and cloud writes are visible through a global, non-blocking persistence/sync indicator and a recoverable pending-data queue.
10. **Small vertical slices.** Implement domain types, repository operations, UI, and tests for each workflow together.

## 5. System context

```mermaid
flowchart LR
    U[Birth attendant] -->|HTTPS / one-handed entry| P[React PWA]
    P <--> IDB[(IndexedDB)]
    P -->|same-origin /api + bearer token| SWA[Azure Static Web Apps]
    SWA --> API[Managed Azure Functions API]
    API --> SQL[(Azure SQL Database)]
    G[Google social identity] --> EID[Microsoft Entra External ID]
    EID -->|OIDC access token| P
    API -->|JWT issuer/audience/signature validation| EID
    API --> AL[Server-side account allowlist]
    P -->|local share, download, print| OUT[Text / PDF / Print]
    P -->|feature-detected tel:911| PHONE[Device calling interface]
    API --> AI[Azure Monitor / Application Insights]
    GH[GitHub Actions + Bicep] -. deployment only .-> SWA
    M[Future management app] -. separate Azure client .-> API

### Azure boundary decisions

- All runtime application endpoints, identity tokens, sync operations, and protected records remain within the Azure deployment boundary except the user's federated authentication at Google and the OS `tel:911` action.
- The field PWA talks only to same-origin `/api` endpoints, never directly to Azure SQL, Key Vault, or an Azure management plane.
- The future management app is a separate client with independently governed authorization. It must not weaken or bypass field-app authentication rules.
- GitHub Actions performs CI/CD only. It must never receive, persist, or log application payloads, database rows, exports, or production credentials.
- Use the generated `azurestaticapps.net` hostname and Azure-managed certificate initially. Add Azure DNS/custom-domain configuration only if explicitly approved.
- No custom VM, container registry, virtual network, API gateway, event bus, cache, or serverless orchestration is required for the initial vertical slice.

### Boundary decisions

- The field PWA talks only to the BFF/API, never directly to a cloud database.
- Microsoft Entra External ID tokens are validated by the Azure Functions API; tokens and identity-provider secrets are never used to call Azure SQL or exposed as database credentials.
- Google credentials and refresh tokens are never exposed to client JavaScript. If the provider issues long-lived tokens, store and refresh them only server-side or use secure, same-site, HTTP-only session cookies.
- The future management app is a separate client with independently governed authorization. It must not weaken or bypass field-app authentication rules.
- A 911 attempt may leave the PWA or invoke an OS dialer. The app must not claim that patient details or geolocation were shared.

## 6. Recommended production stack

### Field PWA

- TypeScript 5+
- React 19+
- Vite
- `vite-plugin-pwa` / Workbox
- React Router
- Zustand for transient navigation/UI state only
- Dexie.js for IndexedDB and live queries
- Zod for runtime validation at storage and network boundaries
- Chart.js with `react-chartjs-2` for chronological bar charts
- `jsPDF` and `jspdf-autotable` for detailed local PDF export
- Vitest, React Testing Library, and `@testing-library/user-event`
- Playwright for mobile and desktop E2E coverage
- ESLint and Prettier

The exact latest package versions must be verified and pinned during scaffolding. Do not blindly reuse stale versions from the original setup notes.

### Backend

- Node.js supported LTS accepted by Static Web Apps managed Functions
- TypeScript
- Azure Functions HTTP triggers; shareable pure-domain service modules rather than a custom Fastify server
- Azure SQL Database as the protected relational store
- Microsoft `@azure/functions`, Azure SQL/`tedious`, and current Microsoft identity token-validation libraries
- Kysely, Drizzle with SQL Server compatibility, or a thin typed T-SQL repository layer; verify SQL Server/Azure SQL support before selection
- Zod/OpenAPI-compatible request and response schemas
- No Redis, Service Bus, queue, Durable Functions, or background worker is required initially
- Idempotent sync requests execute directly in Azure SQL transactions

The API remains a BFF, but a Functions HTTP handler replaces Fastify because an additional web host would duplicate Azure Static Web Apps. A different Azure compute target is acceptable only when it preserves same-origin API behavior, transactional Azure SQL operations, token validation, encrypted deployment configuration, backups, schema migrations, and the approved availability target.

### 6.1 Azure resource inventory

| Azure resource | Initial purpose | Launch tier/cost position | Important limitation |
|---|---|---|---|
| Azure Static Web Apps | PWA shell, custom routing, HTTPS, managed `/api` | Free preferred | No SLA; managed Functions restrictions; three staging environments |
| Managed Azure Functions in Static Web Apps | HTTP-only auth/session status and sync endpoints | Included with SWA managed API | HTTP triggers only; no direct managed identity or Key Vault references |
| Microsoft Entra External ID | Host Google federated sign-in as the consumer identity authority | Free/MAU allowances subject to current pricing | Tenant, app registration, social provider, and capacity/pricing must be verified before release |
| Azure SQL Database | Transactions, sessions, current entities, operation deduplication | Free serverless preferred, AutoPause at free limits | New database only, no SLA, fixed idle auto-pause, inactivity wake-up, regional availability |
| Azure Monitor + Application Insights | Operational logs, traces, failures, alerts | Low-volume sampling/cap; free ingestion allowance subject to terms | Never collect user/session/event payloads; set a daily cap and retention budget |
| Azure deployment settings | Runtime settings for managed Functions | Platform-provided encryption | Not a replacement for managed identity/Key Vault; use only minimal settings |
| Azure Key Vault | Secrets/keys for separately hosted API or future managed identity scenario | Deferred initially | Does not support direct managed-Functions Key Vault references; enables safer credential management after a paid/BYO Functions migration |
| Azure Storage | No initial resource | Not required | Add only for an approved attachment, restorable backup, or export-storage requirement |
| Azure DNS | Optional custom-domain records | Not required initially | Azure-provided hostname is sufficient until branding requires a custom domain |
| Azure Front Door / WAF | Edge WAF/routing | Deferred | Do not add until traffic, SLA, or security requirements justify cost and complexity |
| Azure API Management | External API catalog/gateway | Deferred | The field PWA is the only current client; SWA `/api` is sufficient |
| Service Bus/Event Grid/Storage Queues | Async data flow | Deferred | Sync is short and transactional; no asynchronous operation is approved |
| Azure Cache for Redis | Caching/sessions | Deferred | No server session cache is required; do not cache clinical payloads |

### 6.2 Azure cost and availability posture

- Configure the Azure SQL Free database with `useFreeLimit`/equivalent and `AutoPause`; never silently enable paid overages during development.
- Treat the SQL monthly vCore allowance, storage limit, automatic 15-minute inactivity pause, no-SLA status, and region/subscription limitations as acceptance-test conditions, not hidden platform behavior.
- The field app continues recording to IndexedDB if Azure SQL is paused or unavailable. The outbox retries, and the global sync indicator must remain `Saved on this device` or `Sync paused` until per-operation acknowledgment returns.
- For live deployment, replace one-click free-tier assumptions with explicit availability, recovery-time, and data-loss objectives. Upgrade to an SLA-backed SQL tier if an environment must accept sync continuously.
- Use Azure Monitor metric alerts for SQL free allowance, Function failures, authentication failures, and sustained sync latency; do not alert on record content.

## 7. Cloud sync and authentication architecture

### 7.1 Authentication policy

1. Register the PWA in a Microsoft Entra External ID external tenant and configure Google as an allowed social identity provider.
2. The PWA uses Authorization Code flow with PKCE through Microsoft Authentication Library for browser applications. Do not implement a client-secret OAuth flow in browser code.
3. Microsoft Entra External ID hosts the redirect/login flow. The API validates access-token signature, issuer, audience, lifetime, nonce/context as applicable, and required application permissions/claims.
4. A valid Google/Entra identity is not automatically sufficient. The API maps the stable external identity claim to an active allowlisted account and installation.
5. The PWA keeps access tokens in memory where supported and acquires renewed tokens through the identity library. Do not put tokens in URLs or Local Storage. If a session/cookie design is later introduced, it must be HTTP-only, Secure, and reviewed separately.
6. `/api` requests use a bearer token. Apply CORS only as defense-in-depth; same-origin `/api` routing remains the default. If a future separate origin is used, explicitly allow only approved origins and retain token validation.
7. Expired authentication does not affect local capture. The UI marks cloud sync as paused and retries after the user signs in again.
8. Administrative authorization and the management app are separate concerns and must not be implemented as client-side allowlists.
9. Google credentials or secrets required by Entra are configured in the Entra tenant/Google registration process, not embedded in the PWA or source repository.

### 7.2 Synchronization boundary

Cloud synchronization is append/correction/deletion replication of typed session entities, not a database mirror controlled by IndexedDB internals.

The local outbox is part of IndexedDB and contains only pending operations needed for synchronization:

- unique client-generated `operationId`;
- actor/device/session identifiers;
- entity type and entity ID;
- operation type: `put` or `delete`;
- complete current entity payload for `put`;
- entity revision integer;
- operation timestamp;
- attempt count and last error classification;
- `pending`, `acked`, or `blocked` status.

The server has a unique constraint on `(installation_id, operation_id)`. Repeating an operation returns the same acknowledgment and never creates a duplicate record. A successful transaction records the operation receipt and writes/deletes the current entity atomically.

### 7.3 Sync sequence

1. A user action creates a typed command and captures its timestamp/ID.
2. A Dexie transaction stores the changed current entity and an outbox operation.
3. Only then does the UI render `Saved locally` feedback.
4. The sync coordinator batches pending operations in local order when online and authenticated.
5. The server validates, authorizes, applies, and deduplicates the batch in one database transaction.
6. The PWA marks acknowledged operation IDs as done and updates entities to `cloudConfirmed`.
7. Failed operations stay visible and retry with bounded exponential backoff plus random jitter. `online`, `focus`, `pageshow`, explicit retry, and eligible service-worker background-sync events are triggers.
8. Periodic or background sync must not be assumed. Visible pending state must remain until a foreground/server acknowledgment confirms protection.

### 7.4 Save-state UI

Use a persistent compact indicator with these states:

- **Unsaved — retrying:** captured in volatile memory; IndexedDB write failed. This state must be prominent and persistent until recovery.
- **Saving locally:** immediate transient state; usually very short.
- **Saved on this device:** IndexedDB committed; cloud pending.
- **Syncing:** upload in progress.
- **Cloud confirmed:** latest revision acknowledged.
- **Sync paused:** offline or authentication required; local entry remains available.
- **Sync blocked:** an operation cannot be accepted and needs user/admin resolution.

Do not equate “online” or an HTTP 2xx response with cloud confirmation. Confirmation comes only from per-operation acknowledgments.

### 7.5 Corrections and deletion over sync

- A correction increments the entity revision and creates a `put` containing only the final current value.
- Previous values are overwritten in IndexedDB and PostgreSQL. No `event_history`, changelog, or prior-values column is created for the field app.
- A deletion creates a `delete` operation. The server physically deletes the corresponding entity and the PWA removes it locally.
- No permanent deletion UI is shown while a timer or interval is actively dependent on that item. Prevent orphaned references in the repository transaction rather than requiring the user to understand domain consistency.
- A short-lived synchronization tombstone may be necessary for idempotency/conflict prevention, but it may contain only entity ID, device ID, operation ID, and final revision—never the prior value. Remove it according to a documented retention window after safe replication.
- Ordinary infrastructure/database backups are an operational concern, not a visible correction history. Configure access and retention intentionally; do not surface backup versions in the product.

### 7.6 Conflict policy

The initial field scope is one active device per session and backend is expected to receive monotonic revisions. The server rejects or resolves operations as follows:

- Duplicate operation ID: return previous acknowledgment.
- Lower/equal client revision for a known entity: report a stale operation without overwriting newer data, unless the exact operation already succeeded.
- Higher revision: replace current entity.
- Concurrent future multi-device edits: do not silently last-write-wins. Mark blocked and require an explicitly designed conflict policy before enabling multi-device writes.

The initial implementation must still carry installation ID, revision, and operation ID so a future management client or multi-device scenario cannot silently corrupt records.

### 7.7 Network and payload security

- HTTPS is provided by Azure Static Web Apps in all deployed environments.
- Access to application data uses the External ID access token plus server-side account/installation authorization.
- Validate and limit all payload sizes and batch counts.
- Do not put tokens, session details, or full records in URLs.
- Apply Content Security Policy, secure headers, and Static Web Apps route controls. The token model uses an authorization header rather than a cookie and therefore does not rely on ambient-cookie CSRF behavior; if cookies are added, add CSRF protection.
- Never log tokens, authorization headers, payloads, labels, export content, or clinical values in Application Insights, Functions logs, or GitHub Actions logs.
- Azure SQL encryption at rest, TLS connections, least-privilege database users, and platform backups are mandatory configuration checks.
- The managed Functions launch baseline stores the minimum required SQL connection setting in encrypted Static Web Apps application settings and scopes the database principal narrowly. A production upgrade should use a separately hosted Function with managed identity, Azure SQL Entra authentication, and Key Vault references where supported.
- Enable Azure SQL threat/auditing capabilities only after confirming they do not violate the product's no-payload/no-correction-history requirements and the approved privacy/retention policy.
- Define backup retention, deletion response, breach process, and administrator audit separately from product correction history before real protected data is used.

## 8. Field application modules

```text
src/
  app/                  # app shell, providers, routing, global status region
  auth/                 # session check, login/logout, account state
  components/           # shared accessible controls and layout primitives
  domain/
    types/              # discriminated record types and validated schemas
    commands/           # pure command-to-state transitions
    calculations/       # elapsed, FHT baseline, contraction calculations
    workflow/           # timer/workflow state machines
  db/
    schema.ts           # Dexie versioned schema and migrations
    repositories/       # typed transaction-based write/read operations
    outbox.ts           # local cloud operations and state transitions
  features/
    sessions/
    events/
    shoulderDystocia/
    resuscitation/
    hemorrhage/
    fetalMonitoring/
    contractions/
    emergency/
    corrections/
    export/
  services/
    sync/               # authenticated batching and retry coordinator
    speech/             # feature-detected announcements
    haptics/
    persistence/        # quota, retry, volatile pending capture
  hooks/
    useTimestampClock.ts
    usePersistedTimer.ts
    useOnlineState.ts
    useSyncState.ts
  utils/
  test/

Keep domain and UI separate. React components call application services/commands; they do not directly write Dexie tables, build sync payloads, or query the backend.

## 9. Domain model

Use client-generated UUIDs and explicit discriminated unions. Store timestamps as integer Unix milliseconds, but format local 24-hour time in UI without timezone text. Export includes local display time and unambiguous ISO metadata where needed for fidelity.

### 9.1 Core entities

```ts
type EntityRevision = number;
type Id = string;
type UnixMilliseconds = number;

interface BirthSession {
  id: Id;
  installationId: string;
  label?: string;
  createdAt: UnixMilliseconds;
  startedAt?: UnixMilliseconds;
  completedAt?: UnixMilliseconds;
  status: 'active' | 'closed';
  revision: EntityRevision;
  updatedAt: UnixMilliseconds;
}

interface BaseEvent {
  id: Id;
  sessionId: Id;
  category: EventCategory;
  kind: EventKind;
  occurredAt: UnixMilliseconds;
  revision: EntityRevision;
  updatedAt: UnixMilliseconds;
}

Specialized event types should be discriminated by `kind`, not a generic `details` map. Recommended current types include:

- `birth-event`
- `shoulder-dystocia-start` / `shoulder-dystocia-stop`
- `maneuver-start` / `maneuver-end` / single-press maneuver timestamp with explicit capture mode
- `resuscitation-start` / `resuscitation-stop`
- `resuscitation-action`
- `pph-onset`
- `pph-placenta-status`
- `uterine-assessment`
- `ebl-increment`
- `medication-administration`
- `fht-monitoring-start` / `fht-monitoring-stop`
- `fht-count`
- `fht-skip` (not a chart point, retained as an omission marker)
- `contraction-start` / `contraction-stop`
- `emergency-call-confirmed`

Do not encode current state exclusively as a sequence that must be replayed to answer “what is active?” Store normalized intervals and active references in a derived/session state table, while retaining the events needed for chronology and export.

### 9.2 Session metadata

Do not collect client name, record number, diagnosis, or other identifying information by default. The optional session label is explicitly described as non-identifying in the UI.

A future management app may associate a session with an external record, but that association requires a separate approved schema, authorization policy, and privacy review.

### 9.3 Intervals

```ts
interface TimerInterval {
  id: Id;
  sessionId: Id;
  type: 'shoulder-dystocia' | 'resuscitation' | 'maneuver' | 'fht-monitoring' | 'contraction';
  label?: ManeuverName | ResuscitationActionName;
  startedAt: UnixMilliseconds;
  stoppedAt?: UnixMilliseconds;
  status: 'active' | 'stopped';
  revision: EntityRevision;
  updatedAt: UnixMilliseconds;
}

Store multiple resuscitation/maneuver intervals where workflows allow restarts. The one-press maneuver fallback records `captureMode: 'single-press'` and an `occurredAt`; do not invent a zero-duration `startedAt`/`stoppedAt` pair.

### 9.4 PPH and estimated blood loss

Each EBL action stores:

- added amount in mL;
- resulting running total at transaction time;
- timestamp;
- immutable preset identifier.

The running total is derived from the complete chronological EBL set after every correction/deletion and stored alongside the addition for export stability. A correction must recompute every later running total for that session inside one IndexedDB transaction and enqueue replacement records for affected entries. The UI never calculates a clinical threshold.

Pitocin, Cytotec/misoprostol, and methergine presets require configured fixed values. A preset must contain a stable code plus display label, standardized dose/route, and schema version. Do not permit free-form dose or route entry in v1. Final values are placeholders requiring clinical/product approval before production release.

### 9.5 FHT monitoring

A monitoring period has a client ID, `startedAt`, optional `stoppedAt`, and records for each cycle. Count records are numeric values 6–16. Skips are explicit records, but never chart points and never baseline inputs.

Baseline definition:

- average of numeric count values in the **latest monitoring period**;
- show “documentation-derived baseline” with the input count and observation period;
- no rounding rule may imply clinical precision; UI can display one decimal derived from the arithmetic mean.

The chart displays chronological count columns. Contraction marks overlay/align by timestamps. Do not show a trendline or clinical classifications.

### 9.6 Contractions

A start and matching stop record form a contraction interval. Compute duration from timestamps. Frequency for display is the latest start-to-start interval and may additionally show the arithmetic history required by export. Never infer a contraction from FHT values.

### 9.7 911 call record

Store at minimum:

- `requestedAt`;
- `confirmedAt`;
- `attemptedAt`;
- status such as `confirmed`, `dialer-open-requested`, or `unsupported`;
- browser/OS can report only the attempt, not call connection or completion.

The confirmation dialog is the only exception to the general no-dialog pattern. The local record is committed immediately after user confirmation and before changing `location.href` to `tel:911`.

## 10. Persistence architecture

### 10.1 Dexie database

Use a versioned `BirthDocumentationDatabase` with tables approximately corresponding to:

- `sessions`
- `events`
- `intervals`
- `activeTimers`
- `outbox`
- `exportJobs`
- `appMeta`

Indexes are driven by access paths, including session/date/kind, active interval, pending outbox status, and export-job status. Schema migrations must transform existing data and be tested from representative earlier versions.

Do not use Local Storage as the event database. Local Storage may contain only non-sensitive UI preferences, but IndexedDB is preferred for all durable app state.

### 10.2 Repository rule

All persisted transitions pass through a typed repository method. A repository method:

1. validates its command;
2. creates IDs and timestamps if the caller did not already do so;
3. executes all local entity changes plus the corresponding outbox operation in one Dexie transaction;
4. returns a domain result only after the transaction commits;
5. never performs speech, haptics, network, or route changes inside the transaction.

Rapid general-event taps intentionally create distinct records and are not debounced/deduplicated. Only transport retry is deduplicated by operation ID.

### 10.3 IndexedDB failure and volatile capture

Because the selected product policy permits continued capture if IndexedDB fails, implement a `volatilePendingCapture` buffer with explicit limitations:

- It is held in memory and is not available after tab/process termination.
- UI shows `Unsaved — N retained in memory` continuously, outside scroll areas.
- Every pending command retains its original captured timestamp and generated ID.
- A recovery worker retries a transaction without regenerating timestamps/IDs.
- A failed event must not show a normal success tick or `Saved locally`.
- Offer `Retry save now` and a text snapshot of pending data before closing/navigating. Do not claim the snapshot is a cloud backup.
- If browser storage is unavailable at startup, show a blocking persistence warning while allowing a clearly labeled volatile emergency capture mode only if that limitation is understood and visible.
- Do not silently discard the volatile buffer when switching routes or dismissing panels.

This is a last-resort usability measure, not an offline durability substitute. Engineers must test quota, private-browsing, denied storage, and transaction-abort behavior.

### 10.4 Persistent storage request

Use `navigator.storage.persist()` only at an appropriate, non-emergency moment and only after explaining what it can and cannot guarantee. Check `navigator.storage.persisted()` and estimate quota. Never state that local records are literally guaranteed forever; the contract is “retain until explicit deletion,” subject to device/browser policy.

## 11. Timer and workflow architecture

### 11.1 Clock model

- Wall clock (`Date.now()`): authoritative captured record and persisted timer start/stop timestamp.
- Monotonic clock (`performance.now()`): optional in-session calculation validation; never persistence authority.
- Display loop: redraw every 200–500 ms by subtracting timestamps; do not increment a counter.
- On `visibilitychange`, `focus`, and `pageshow`, immediately recalculate.

The app must survive page reload and browser suspension by recovering each active timer from `activeTimers`/interval tables.

### 11.2 Urgency state

The PWA maintains a global active-state region visible across routes. It lists every active critical timer with a short label, elapsed time, and relevant action. It must not be covered by a workflow panel, dialog, session log, or FHT overlay.

If several timers run, display all active elapsed values rather than hiding one behind navigation. A tap may focus its detail screen without stopping it.

### 11.3 Shoulder dystocia

- Shoulder action records `head born / body not born` state and starts an interval immediately.
- Maneuvers remain available while the timer is visible.
- Maneuver cards offer Start and End. End without a running start records a one-press timestamp with explicit fallback metadata.
- `Baby born` records birth and stops the dystocia interval in one transaction; it then opens a dismissible resuscitation panel.
- If starting/stopping storage fails, do not falsely claim transition; capture the failure state as described in section 10.3.
- Announce elapsed time at approximately each 30-second boundary. Coalesce/cancel stale speech; never queue unbounded speech.

### 11.4 Resuscitation

- Can be started directly or as a result of shoulder `Baby born`.
- Every start/stop creates a distinct interval, so restart history is represented as intervals even though correction history is not.
- Actions create action events; duration-bearing actions that use start/end capture an interval.
- A prominent STOP remains outside scroll content and cannot be confused with panel dismissal.
- Dismissing “not needed” hides the action panel but must not silently stop an active timer.

### 11.5 FHT cycle

Use a persisted monitoring-period start and pure cycle calculation from `Date.now()`. A finite-state machine controls:

1. `idle`
2. `counting`
3. `awaiting-count` at the five-second boundary

At five seconds, the state must turn red with explicit text and allow 6–16 or Skip. Count buttons are disabled before the boundary. A count/skip is recorded with cycle timing and returns immediately to the next cycle. Monitoring continues until explicitly stopped.

Do not use one `setTimeout(5000)` as the only source of state. Recalculate from timestamps on redraw/visibility change.

## 12. Frontend architecture and UX contract

- Follow the visual hierarchy and touch sizes in `DESIGN_SYSTEM.md`; do not reproduce the prototype's inline implementation.
- Use CSS Modules or a deliberately organized global design-token layer. Tailwind is not required; choose one styling system and keep it consistent.
- Every workflow screen has a stable heading/state/action region and independent, newest-first session log where the design requires it.
- Minimum touch target 48 px; critical emergency controls preferably 56–64 px.
- Never use page-level scrolling for the primary phone workflow; allow only the session log/long detail region to scroll.
- Active timer, EBL, and persistence/sync states remain visible.
- Use semantic buttons, accessible names, visible focus, status announcements, and reduced-motion support.
- Visual red states pair text and shape. Do not rely on red alone.
- Ordinary events use a brief haptic/visual acknowledgement only after local write success; no success modal.
- 911 is the only blocking confirmation for event capture and may be omitted if an OS/browser cannot invoke calling.

### Route/layout recommendation

- `/` or `/sessions`: retained session list and new session action
- `/session/:id`: session home and repeatable events
- `/session/:id/shoulder`
- `/session/:id/resuscitation`
- `/session/:id/hemorrhage`
- `/session/:id/monitoring`
- `/session/:id/contractions`
- `/session/:id/emergency`
- `/session/:id/corrections`
- `/session/:id/export`
- `/settings`: account, storage, sync, speech/haptics preferences, disclaimer
- `/auth/callback`: BFF/OAuth completion

A responsive navigation control can preserve the prototype's route set, but active timers and global persistence state live in the app shell rather than in each route.

## 13. Cloud API contract

Use a versioned JSON API at same-origin `/api/v1`, implemented as Static Web Apps managed Azure Functions. Use generated OpenAPI types if practical without introducing an API gateway. Endpoints may evolve, but the field API needs at least:

- `GET /api/v1/auth/session`: authenticated internal user/account state derived from the validated External ID token
- `GET /api/v1/sync/status`: account, service, and Azure SQL availability state where actionable to the user
- `POST /api/v1/sync/operations`: batch `put`/`delete` operations

Sign-out is implemented through the External ID/MSAL flow rather than a custom backend OAuth session endpoint.

`POST /sync/operations` request:

```ts
interface SyncBatchRequest {
  installationId: string;
  operations: SyncOperation[];
}

interface SyncOperation {
  operationId: string;
  entityType: 'session' | 'event' | 'interval';
  entityId: string;
  sessionId: string;
  action: 'put' | 'delete';
  revision: number;
  occurredAt: number;
  payload?: unknown;
}

Response includes one result per operation:

```ts
interface SyncOperationResult {
  operationId: string;
  state: 'accepted' | 'duplicate' | 'rejected';
  code?: 'unauthorized' | 'stale_revision' | 'invalid_payload' | 'quota' | 'server_error';
  serverRevision?: number;
}

Rules:

- The server derives authenticated user/organization ownership from the server session; clients cannot select an arbitrary owner in JSON.
- Validate `installationId`, UUIDs, event discriminants, timestamps, revision, fixed presets, and payload size.
- Apply the whole batch transactionally where possible, while returning per-operation idempotency results.
- Do not use HTTP status as a success signal for a mixed batch. Inspect every operation result.
- Rate-limit at account/installation boundaries in the API logic because API Management is out of initial scope; Static Web Apps platform protections still apply.
- Error responses must never include raw payloads.

A later query API for the management app can be added independently. It should not be required for field syncing and must enforce separate access control.

## 14. Backend data model

Use Azure SQL relational tables with UUID/`uniqueidentifier` identifiers and integer row revisions. Recommend normalized/current-value tables rather than a direct copy of IndexedDB internals. Recommended tables:

- `accounts`: internal identity, stable External ID/Google-linked identity subject, email, authorization status, created/updated dates
- `installations`: stable device/application installation registration owned by an account
- `birth_sessions`: application session metadata
- `birth_events`: normalized typed event current values with session/kind/occurred-time indexes
- `timer_intervals`: active/stopped intervals and revisions
- `sync_operations`: dedupe key `(installation_id, operation_id)`, result, entity type, entity/session IDs, revision

Do not store Google or External ID access tokens in Azure SQL. Avoid storing full event payloads in application audit logs.

Use Azure SQL `json`/`nvarchar(max)` payload fields only at a validated API boundary when normalization would be disproportionate. Store reportable fields such as session, entity kind, timestamp, and ownership in indexed columns. At minimum, index account, session, event kind, occurred time, and the operation dedupe key so a future management app can query protected copies without replaying opaque blobs.

All accepted batch operations and the corresponding dedupe receipt must commit in one Azure SQL transaction. The unique constraint on installation plus operation ID is the authoritative duplicate guard; application checks alone are insufficient.

### 14.1 Azure SQL schema and migrations

- Keep migration SQL/Bicep-adjacent scripts under source control and deploy them through GitHub Actions using an approved migration identity.
- Do not use broad public database firewall rules. Prefer the supported Static Web Apps/Functions connectivity pattern and Entra/least-privilege database identities for the approved tier; document any network exception explicitly.
- Plan for Azure SQL connection retry on login and auto-resume delay when using serverless/free compute.
- Test point-in-time restore in a nonproduction resource group; a platform backup is not a substitute for a tested recovery runbook.

## 15. Export architecture

All exports are generated locally from a query snapshot of one session; they do not depend on the backend.

### 15.1 Text

The share-first path creates a structured, complete plain-text summary and uses this fallback order:

1. `navigator.share` when supported;
2. clipboard copy when permission is available;
3. downloadable `.txt` file;
4. in-page selectable text as final fallback.

Include:

- session identifier/optional non-identifying label;
- local created/start/end times;
- full chronology newest-first or chronological as selected but consistent;
- grouped event sections;
- all final values, FHT counts and skips, contractions/durations/frequency, maneuvers, resuscitation intervals/actions, EBL additions and every running total, medication presets, 911 attempt states;
- documentation-derived FHT baseline label;
- final corrected values only;
- no correction/deletion history.

### 15.2 PDF and print

Use jsPDF + AutoTable for a detailed PDF. Use browser print CSS as a fallback, with text always available. PDF generation should process from a typed view model, not DOM extraction of the active screen. A very long session must paginate without data truncation.

### 15.3 Export queue

An `exportJobs` table stores requested local generation jobs and status (`pending`, `processing`, `completed`, `failed`). Retry generation after app reopen. The queue does not need connectivity for local file generation, but it can wait/retry if a platform sharing target needs availability.

Cloud synchronization has its own outbox and must not be conflated with export jobs. Export completion does not mean cloud confirmation and cloud confirmation does not mean an export was shared.

## 16. Speech, haptics, and OS capabilities

Create adapter interfaces so every optional API is feature-detected and replaceable:

- `SpeechAnnouncer` with `announceElapsed` and `cancel/coalesce` behavior;
- `Haptics` with supported no-op fallback;
- `ShareService` with capability selection;
- `EmergencyDialer` that can only request a `tel:911` navigation and record the result of that request;
- `StorageCapabilityService`;
- `NetworkCapabilityService`.

Speech synthesis does not queue indefinitely. Timers stay visible if speech is unavailable or denied. Never treat speech as a clinical instruction; only announce elapsed time and state cues.

## 17. Offline installation

Vite PWA Workbox configuration must precache the versioned shell and immutable build assets. Runtime caching must not hold user records or authenticated API responses. User/session data resides only in IndexedDB and Azure SQL.

The service worker may:

- cache application assets;
- trigger eligible sync attempts after reconnect when browser support permits;
- serve the app shell offline.

It must not cache bearer tokens, Authorization headers, authenticated API responses, or server sync status containing protected information. Azure Static Web Apps headers and route configuration must permit the PWA service worker and immutable assets to load while preventing accidental caching of `/api` responses.

It must not pretend to synchronize while the browser is fully terminated. The foreground coordinator retries on the next valid opportunity and exposes the pending state.

Use service-worker testing in a production build/preview, not the Vite development server. Include a deployment smoke test against the Azure Static Web Apps production environment after each release.

## 18. Testing strategy and quality gates

### 18.1 Unit tests

Cover pure code for:

- elapsed-time and refresh recovery;
- 30-second milestone calculation;
- FHT state machine, 6–16 validation, skips;
- latest-period baseline;
- contraction duration and latest start-to-start interval;
- maneuver fallback and interval transitions;
- resuscitation restart intervals;
- EBL running-total recomputation after correction/deletion;
- replacement-only corrections;
- structured schema validation;
- outbox operation deduplication;
- stale-revision/conflict policy.

Freeze/mock time. No real identifiers or patient data may appear in fixtures.

### 18.2 Repository integration tests

Use real IndexedDB/Dexie in browser integration tests for:

- repeated event presses as separate IDs;
- transaction commit before UI success;
- reload while timers are active;
- deletion and correction propagation without previous values;
- quota/transaction rejection and volatile-buffer recovery;
- schema migration;
- offline outbox persistence.

### 18.3 Backend tests

- A Google identity authenticated through Microsoft Entra External ID is rejected unless allowlisted by the API.
- Entra token issuer, audience, expiry, signature, and required claims are enforced.
- Invalid or revoked account/installation access is denied.
- Duplicate operation ID returns the same acknowledgement through Azure SQL transaction behavior.
- Corrected revision replaces current value.
- Deletion removes current value.
- One invalid operation does not compromise ownership checks.
- Payload limits and malformed discriminated unions are rejected.
- Azure SQL auto-resume/connection retry behavior is covered by integration tests or a documented retry harness.
- No tokens, secrets, or record payloads are present in Functions/Application Insights/GitHub logs.

### 18.4 Component tests

Test each workflow's visible state, disabled/enabled controls, touch labels, persistence/sync states, correction replacement, and transitions. Mock speech, sharing, haptics, calling, and remote requests at capability boundaries.

### 18.5 Playwright/E2E

Run representative workflows at 390 × 844 and desktop dimensions, including:

- repeat event recording;
- all urgent timer transitions and simultaneous timers;
- reload/background timer recovery;
- resuscitation dismissal vs stop distinction;
- PPH onset, tone, fixed medication, and EBL entries;
- FHT count gating, skip, baseline, chart and contraction overlay;
- 911 confirmation and logged attempt with mocked `tel:` behavior;
- corrections and permanent deletion with no prior values in UI/export;
- offline capture, reconnect retry, authenticated duplicate batches;
- save/sync indicator states;
- offline app reopen;
- complete text/PDF export for a long session;
- mobile touch-target and no-whole-screen-scroll assertions.
- Entra External ID login and unauthenticated/expired-token sync behavior;
- production Azure Static Web Apps route and service-worker behavior;
- Azure SQL unavailable/resuming state and local outbox recovery;

### 18.6 Mandatory gates before feature completion

1. Formatting and lint pass.
2. TypeScript build passes without suppressed type errors.
3. Unit and component tests pass.
4. Focused real-browser IndexedDB tests pass.
5. Relevant Playwright workflow passes on mobile and desktop projects.
6. PWA production build works offline after first load.
7. PDF and text exports include all final records.
8. No recommendation, diagnosis, threshold, or protocol prompt appears.
9. No correction history or old deleted content appears in the product/export.
10. Active timers survive refresh/background suspension.
11. Local and cloud-sync failure states remain visible and recoverable.
12. Dependency, Azure identity, token validation, SQL access, and secret/security checks pass.
13. Static Web Apps and Azure Functions deployment settings contain no client secrets, access tokens, or event data.
14. Application Insights sampling/cap/retention is configured and payload redaction is verified.
15. The selected Azure tier limitations and recovery behavior are reviewed against the launch objective.

No agent may call the app clinically ready. Clinical validation and production privacy/security review are separate approvals.

## 19. Delivery plan

### Milestone 0 — decisions and scaffolding

- Confirm production medication preset dose/route values and PPH options with the product/clinical owner.
- Scaffold a monorepo with `apps/field-pwa`, `apps/api` (managed Azure Functions), `packages/domain`, `packages/contracts`, and `infra/bicep`.
- Pin package versions accepted by the current Static Web Apps managed Functions runtime and add GitHub Actions CI/CD with Azure federated OIDC credentials.
- Create a single development resource group and U.S. region, then provision Entra External ID app registration, Static Web Apps, Application Insights, and Azure SQL through reviewed Bicep/portal configuration.
- Never commit OAuth credentials, SQL credentials, SWA deployment tokens, or Azure resource secrets.

### Milestone 1 — foundation

- Shared domain schemas and discriminated unions.
- Dexie v1, repository interface, time utilities, test fixtures.
- PWA shell, route shell, design tokens, global timer/persistence regions.
- Microsoft Entra External ID with Google federation and server-side allowlist.
- Azure SQL schema/migrations and a minimal managed Function health/sync endpoint.

### Milestone 2 — sessions, events, corrections, sync

- Session lifecycle and optional non-identifying label.
- Repeatable general events.
- Local outbox and server dedupe endpoint.
- Visible durable/sync states.
- Corrections and approved permanent removal.

### Milestone 3 — urgent workflows

- Shoulder, maneuvers, birth transition, resuscitation.
- Concurrent timestamp-derived intervals and speech adapter.
- PPH presets, tone/location, EBL additions and medication controls.
- 911 confirmation/attempt logging.

### Milestone 4 — monitoring

- Persistent FHT monitoring period and 5-second cycles.
- Numeric counts, skip omission, baseline, chronological chart.
- Contraction controls, durations, latest frequency, chart alignment.

### Milestone 5 — export and recovery

- Full text share/copy/download.
- Detailed paginated PDF and print fallback.
- Export queue.
- Offline, quota, sync retry, and recovery tests.

### Milestone 6 — hardening

- iOS/Android Safari-Chromium matrix.
- Accessibility and mobile usability.
- Azure SQL free-limit, auto-pause, recovery, migration, and connection-retry drills.
- Static Web Apps/Functions limits, Entra session behavior, Application Insights redaction, and deployment rollback.
- Security review and decision on whether to remain Free or upgrade to SLA-backed Azure services before live-data launch.

## 20. Open decisions before real-data release

These are intentionally unresolved and must be approved by the product owner rather than guessed by an implementing agent:

1. Final fixed medication labels, doses, routes, and preset identifiers.
2. Final PPH uterine-position option wording.
3. Exact account allowlist administration UI/workflow and its Azure deployment owner.
4. Final Azure subscription, tenant, U.S. region, resource group, environment naming, and residency requirements.
5. Session closure/reopen policy and whether closed sessions remain editable.
6. Azure SQL/cloud retention, deletion, backup retention, legal/privacy policy, and point-in-time restore objective.
7. How long idempotency/tombstone records remain in Azure SQL.
8. Entra session/token duration versus emergency field workflow.
9. Managed Functions SQL-credential mechanism during the Free launch baseline, and the trigger for migration to managed identity/Key Vault.
10. Whether a downloaded restorable backup is desired later (not approved in the interview; exports are currently for reference, not restoration).
11. Formal privacy/security and clinical validation scope.
12. Which service availability, recovery-time, and recovery-point objectives require paid Azure SLA-backed tiers.

## 21. Explicit non-goals

Do not add:

- treatment thresholds, recommendations, prompts, protocols, or diagnostic classifications;
- geolocation or automatic patient-detail sharing during 911;
- a second emergency number;
- cloud sync through direct browser-to-database credentials;
- hidden correction history or an audit UI;
- free-form medication dosing by default;
- EHR integration;
- real patient data in tests, screenshots, logs, or fixtures;
- authentication or server-based clinical decision logic inside the device capture path;
- multi-device concurrent editing before a conflict policy is approved;
- a claim that Azure Free-tier services, PWA/browser storage, background synchronization, or calling behavior is guaranteed by an SLA;
- runtime hosting, data flow, or user-data storage outside Azure;
- custom infrastructure, containers, Service Bus, Redis, or API Management without an approved requirement.

## 22. AI implementation instructions

When an AI agent begins production work:

1. Read `appidea.txt`, `AGENTS.md`, the design documents, and this file in full.
2. Ask for the open decisions in section 20 only when they block the selected milestone; do not invent clinical preset values.
3. Work in vertical slices: schema/domain, repository/API, UI, tests, then documentation.
4. Prefer repository and service boundaries already specified here; do not make components write directly to Dexie or call fetch ad hoc.
5. Never mark UI success before a Dexie transaction commits.
6. Never remove the visible pending/local/sync distinction to simplify presentation.
7. Keep optional browser APIs behind adapters and always provide the documented fallback.
8. Run focused tests first, then lint/build/PWA build and the affected Playwright suite.
9. State all browser, OS, security, and manual-test limitations in the final handoff.
10. Preserve the documentation-only and replacement-only behavior through all UI, API, charts, and exports.
11. Treat all Azure SQL and Static Web Apps Free-tier limitations as explicit launch constraints, and do not silently enable paid overages or deploy resources outside Azure.
12. Use Bicep plus GitHub Actions with Azure OIDC/federated credentials for infrastructure and delivery. Never commit Azure deployment tokens or put runtime payloads in workflow logs/artifacts.