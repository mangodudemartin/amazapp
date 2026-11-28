# Birth Event Documentation App — AI Agent Instructions

## 1. Purpose and Scope

Build a browser-first, installable PWA for documenting labor and birth events in community and home-birth settings. The app is primarily a one-handed, fast-entry clinical documentation tool for a solo midwife or birth attendant. It does **not** provide diagnosis, recommendations, clinical decision support, or protocol enforcement.

The authoritative product requirements are in `appidea.txt`. Use that file for all feature decisions. Do not add clinical treatment algorithms, thresholds, diagnoses, or recommendations unless the user explicitly requests and approves them.

This is an emergency-adjacent documentation prototype. Preserve speed and reliability over polish. Any screen used during shoulder dystocia, resuscitation, or postpartum hemorrhage must remain usable with one hand, large touch targets, clear contrast, and no modal workflow that blocks visibility of active timers.

## 2. Required Product Behaviors

### 2.1 Session and event logging

- Support creating and reopening indefinitely retained birth sessions.
- Use local device time and display local 24-hour timestamps; do not initially display timezone or UTC offsets.
- Every event button press creates a timestamped record. Repeat presses create additional records, not replacements.
- Allow later correction of a timestamp or value.
- Corrections replace the original value and must not expose any visible correction history or audit trail. UI copy should make the replacement behavior clear where needed.
- Store complete session content locally forever, subject to browser storage limits and explicit device recovery/export constraints.
- Preserve entries when the network is unavailable and provide a manual export option at all times.

### 2.2 General event controls

Implement one-tap controls for:

- Rupture of membranes
- Crown
- Second stage
- Head born
- Birth
- Birth of placenta
- First cry
- First latch

Each control should:

1. Capture `Date.now()`/wall-clock time immediately.
2. Persist the entry in IndexedDB before acknowledging success.
3. Support a later edit/correction interaction.
4. Support repeated presses with separate chronological entries.
5. Produce a visual and optional haptic confirmation without an intrusive dialog.

### 2.3 Shoulder dystocia and maneuvers

- A shoulder-dystocia action indicates that the head is born but the body is not yet born.
- Pressing it starts an elapsed timer immediately.
- The timer continues visibly while maneuver controls remain open.
- Announce elapsed time aloud every 30 seconds using text-to-speech when available.
- Include maneuver controls for Gaskin, McRoberts, posterior arm, woods, corkscrew, and suprapubic pressure.
- Each maneuver supports:
  - Start timestamp
  - End timestamp
  - Optional one-press timestamp fallback
  - Later correction
- Maneuvers can remain on screen while the timer is active.
- A single `Birth` or `Baby born` control stops the shoulder-dystocia timer and records the birth confirmation time.
- Stopping the shoulder-dystocia timer must open the resuscitation action panel, but the user must be able to immediately dismiss/disregard it if resuscitation is not needed.

### 2.4 Resuscitation

- Resuscitation controls include stimulation, PPV, LMA placed, and suction.
- The resuscitation timer may be started directly or by the shoulder-dystocia birth control.
- Every action must log timestamp, action, and elapsed duration if an action start/end is used.
- The timer announces elapsed time every 30 seconds until explicitly stopped.
- Display a prominent `STOP` control and prevent accidental timer dismissal.
- A stopped timer may be restarted, creating a distinct timer interval if the workflow requires it.

### 2.5 Postpartum hemorrhage

- No clinical prompts or protocol recommendations should be generated.
- Record PPH onset as a timestamped event.
- Provide a pre-set, one-touch library of records, including:
  - Placenta delivered/not yet confirmed
  - Uterine tone: firm or boggy
  - Uterine position/heights below the umbilicus
  - Massage or other documentation options only if explicitly part of future approved presets
  - Pitocin administrations (standardized dose, such as 10 mL)
  - Cytotec/misoprostol
  - Methergine
- Medication controls use fixed standardized values and fixed buttons. Do not implement free-form dosing by default.
- Keep an estimated blood loss (EBL) control continuously available during hemorrhage tracking.
- Show an always-visible running EBL total.
- Show three preset one-press increments and one-tap increment actions.
- Each increment press must add to the running total and create a timestamped trend entry.
- Do not calculate clinical thresholds or give medication guidance.
- Uterine tone entry should capture at minimum firm/boggy and one of the defined below-umbilicus height options.

### 2.6 911 control

- United States 911 only for the prototype.
- Pressing `Call 911` displays a confirmation dialog before calling.
- Record an event in the session log immediately after confirmation, including confirmation time and call status.
- Log the attempt locally even if the browser cannot complete the call.
- Browser/PWA behavior may leave the app or invoke the operating system dialer through `tel:911`; a browser cannot guarantee that a call remains open inside the PWA.
- Do not claim that geolocation or patient details are automatically shared unless a platform-specific native implementation has been added and validated.
- Do not add an emergency number that the app cannot confidently invoke on a supported device.

### 2.7 Fetal heart tones

- Monitoring starts only on explicit user action and keeps a continuous timer until stopped.
- Use a 5-second count cycle.
- During the last second or exactly at 5 seconds, change the timer/counting area to red and produce a clear visual cue.
- After the timer reaches 5 seconds, allow entry of a count from 6 through 16 using large controls.
- Provide `Skip` so missed counts do not create chart points or affect baseline calculations.
- Repeat cycles automatically until monitoring is stopped.
- Run for as long as the user chooses.
- Keep the count cycle simple and immediately retryable after entry.

### 2.8 Contractions

- A contraction has explicit start and stop controls.
- Record start and stop timestamps.
- Calculate duration from timestamps.
- Calculate frequency from the chronology of starts and stops for display and export.
- Do not infer contraction state from fetal heart-tone data.

### 2.9 Fetal heart-tone chart

- Plot numeric counts chronologically.
- Do not plot skipped counts.
- Show a baseline calculated as the average of counts within the latest monitoring period.
- Show trend data and overlay or align contraction start/stop marks.
- Clearly label baseline/trend output as documentation-derived calculations, not clinical diagnosis.
- Do not show normal/abnormal classifications, triggers, or medical recommendations.

### 2.10 Export and data retention

- Retain every session indefinitely in local storage.
- Export a structured detailed PDF and shareable text summary.
- PDF and text export must include the complete session chronology, grouped sections, original data values, all FHT counts, skips as omission markers if appropriate, contractions, EBL additions and running totals, maneuvers, resuscitation actions, and corrections as final replaced values.
- Do not include correction history in exports or UI, as it is not required for this prototype.
- No EHR integration is required for the prototype.
- Implement an export queue so requested exports retry automatically when connectivity returns; for browser/PWA export, sharing/PDF generation can be local and should not depend on a server.

## 3. Recommended Tech Stack

Use a modern PWA stack that works across iOS, Android, tablets, and desktop browsers:

- TypeScript
- React
- Vite
- CSS Modules or Tailwind CSS; choose one and use consistently
- Zustand or Redux Toolkit for UI/session state
- Dexie.js for IndexedDB persistence
- Chart.js or ECharts for FHT timeline charts
- jsPDF and jsPDF-AutoTable or a serverless browser print implementation for PDF export
- `vite-plugin-pwa` with Workbox for installability and offline asset caching
- Web Speech API (`speechSynthesis`) for timer announcements
- Web Share API and print/print-to-PDF as fallback export mechanisms
- ViteVitest for unit tests and Playwright for browser/E2E tests
- ESLint and Prettier for consistent code quality

A backend is not required for the prototype. Do not introduce authentication or server storage unless explicitly requested. A Capacitor wrapper should be considered only when browser APIs cannot satisfy later requirements such as guaranteed native calling or background behavior.

### Technology constraints

- Use no server-side clinical storage.
- Keep all personal and session data local for prototype privacy expectations.
- Use browser APIs behind feature-detection and capability fallbacks.
- Do not depend on cloud sync for core workflows.
- Do not use real patient data in local development or tests.
- Test Safari/iOS, Android Chromium, and desktop Chromium/Firefox when practical.

## 4. Architecture

Organize the app into clear feature modules:

```text
src/
  app/                 # app shell, providers, route setup
  features/
    events/            # general event controls and correction UI
    shoulderDystocia/  # timer, maneuvers, birth transition
    resuscitation/     # action panel and timer
    hemorrhage/        # PPH session, medication presets, tone, EBL
    fetalMonitoring/   # 5-second timer, counts, skips, baseline, chart
    contractions/      # start/stop recording and frequency calculations
    emergency/         # 911 confirmation and call logging
    export/            # PDF, text, print, and share
  domain/              # pure types, calculations, and state transitions
  db/                  # Dexie schema and repositories
  hooks/               # timer, speech, visibility, persistence hooks
  components/          # shared accessible controls
  utils/               # time, formatting, and feature detection
  test/                # fixtures and test helpers
```

### State and persistence separation

- Keep domain state independent from UI components.
- Every persisted action should pass through a typed repository function.
- Persist immediately; do not wait for a network request or periodic autosave.
- Update UI optimally after successful local write and retain an error state if persistence fails.
- Use monotonic elapsed timing for timers while capturing wall-clock timestamps for records.
- Recover timers and sessions after a page refresh from persisted start timestamps.
- Treat browser suspension/backgrounding conservatively: timer elapsed values must derive from persisted start time plus wall clock, not a count of JavaScript ticks.

## 5. Domain Model

Use explicit, strongly typed models. Suggested entities:

- `BirthSession`: ID, createdAt, updatedAt, event list, active timers, status
- `TimestampedEvent`: ID, sessionId, category, type, timestamp, optional details, replaced current value
- `TimerInterval`: ID, type, startedAt, stoppedAt, status
- `ManeuverRecord`: maneuver, startedAt, endedAt, optional uncertainty flag
- `ResuscitationAction`: action, timestamp, startedAt, endedAt, optional duration
- `HemorrhageRecord`: onsetAt, placenta status, uterine tone, uterus level, EBL entries, medication entries
- `EblEntry`: addedAmount, runningTotal, timestamp
- `MedicationEntry`: presetName, standardized dose, timestamp
- `FetalHeartToneCount`: timestamp, count or skip flag
- `Contraction`: startedAt, stoppedAt, duration
- `EmergencyCallRecord`: requestedAt, confirmedAt, status, attemptedAt

Correction behavior:

- Corrections replace the current field value.
- Preserve the latest corrected value only.
- Do not create a hidden or visible correction history.
- Show the corrected value consistently in UI, export, and chart output.

## 6. Timing and Concurrency Rules

- Capture timestamps immediately on user action, before speech or navigation side effects.
- Use `performance.now()` or elapsed wall-clock calculations only for in-session timer display.
- Recalculate active elapsed duration from persisted start timestamp after reload or suspension.
- Store both local display time and ISO-compatible timestamp metadata if needed for export; the UI can remain local-time only.
- Guard against duplicate rapid button presses only if the feature explicitly requires it. General event controls intentionally allow repeated records.
- At timer boundaries, avoid setInterval drift by recalculating elapsed time from timestamps.
- Schedule no timer work in an animation frame alone; include a timestamp-based fallback.
- Speech announcements must not queue endlessly. Cancel or coalesce if a browser is already speaking.
- Provide a visible timer even if speech synthesis, haptics, or network APIs fail.

## 7. UI/UX Requirements

### 7.1 General

- Prioritize speed and glances over navigation depth.
- Use large, clearly labeled buttons with ample separation.
- Responsive layouts must support small phones in portrait and tablets in landscape.
- Keep active timers in a persistent, visible region.
- Use 44 px minimum touch targets; 48–64 px is preferred for critical emergency controls.
- Preserve orientation and scroll position when opening panels.
- Avoid destructive confirmation dialogs for ordinary event entry.
- Use confirmation only for 911 or irreversible session actions.
- Do not use small red-only signals: pair red with text and shape where possible.

### 7.2 Accessibility

- Semantic HTML and visible keyboard focus.
- Accessible names for every icon-only control.
- Large readable typography with high contrast.
- Screen-reader announcements for timer milestones and count completion, but prevent continuous screen chatter.
- Respect reduced motion and haptic preferences.
- Keep critical actions keyboard reachable.
- Do not rely on color alone for timer state.

### 7.3 FHT monitor

- The count area should begin neutral and turn red on the final count state.
- Display a clear count prompt at/after five seconds.
- Provide immediate beat-count buttons for 6–16 and a prominent `Skip` action.
- Present chart data horizontally on small screens and support a scrollable timeline for long sessions.
- Contraction start/stop controls must remain visible while the FHT monitor is active.

### 7.4 Emergency screens

- Use a high-contrast layout and one-finger interaction.
- Place `STOP` and birth controls outside scrollable lists when possible.
- Ensure maneuver choices do not cover the timer.
- Keep PPH EBL controls accessible in the same persistent region.

## 8. Offline and Persistence Strategy

- Cache application shell, JavaScript, CSS, fonts, and icons with Workbox.
- Use Dexie/IndexedDB as the source of truth for sessions and events.
- Enable persistent storage when supported and request it only when appropriate.
- Detect storage quota or IndexedDB errors and surface clear in-app errors.
- Never silently discard entered records if storage fails.
- Perform writes in IndexedDB transactions.
- Maintain an export queue in IndexedDB with statuses such as pending, completed, and failed.
- Since PDF/text generation can remain local, sync only a future server integration; do not depend on export automation for core record saving.
- Test offline startup after the app has been installed and after the device is back online.
- Devise a migration strategy for Dexie schema upgrades and test upgrades with representative data.

## 9. Local Development and Debugging

### Initial setup

```bash
node --version
npm --version
npm create vite@latest . -- --template react-ts
npm install
npm install dexie dexie-react-hooks react-router-dom zustand chart.js react-chartjs-2 vite-plugin-pwa jspdf jspdf-autotable
npm install -D vitest @vitest/ui @testing-library/react @testing-library/user-event jsdom prettier eslint-plugin-react-hooks eslint-plugin-react-refresh playwright @playwright/test
```

Use Node.js 20.19+ or 22.12+ compatible with the selected Vite release.

### Package scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "lint": "eslint .",
    "format": "prettier --write ."
  }
}
```

These scripts may be adjusted once the project is scaffolded, but maintain equivalent responsibilities.

### Running locally

- Run `npm run dev` and open the Vite URL.
- Use HTTPS or `localhost` for APIs that require secure contexts.
- Test PWA service workers with `npm run build && npm run preview`, not just `npm run dev`.
- Use Vite host flags to expose the app to local mobile devices on a trusted LAN only.
- Never expose fake patient identifiers or real clinical data on a public tunnel.

### Debugging timers

- Add unit tests around active timer start, stop, elapsed calculation, and page reload recovery.
- Freeze/mock `Date.now()` in Vitest tests.
- Test timer behavior while the tab is throttled or suspended.
- Use browser DevTools performance and application panels.
- Inspect IndexedDB in Chrome/Firefox/Safari DevTools where supported.
- Add a local diagnostic-only `test clock` mode behind an environment flag if needed; do not let it affect production code or export timestamps.
- Verify speech synthesis availability and availability changes with feature detection.

### Debugging persistence

- Test a first launch with empty database.
- Test schema upgrade from previous Dexie versions.
- Test page reload mid-timer.
- Test browser close/reopen mid-monitoring session.
- Test storage quota rejection.
- Test malformed/corrupt record behavior in a disposable browser profile.
- Never use Local Storage as the primary event database.

### Browser automation

- Add Playwright tests for:
  - Every general event creates a separate entry
  - Corrections replace values
  - Shoulder-dystocia timer, maneuver, birth transition, and resuscitation start
  - Resuscitation action duration and stop
  - PPH onset, medications, tone, and EBL increments
  - 911 confirmation and logged attempt
  - FHT 5-second cycle, count entry, skip, chart, baseline, and contraction marks
  - Offline reload and export generation
- Run mobile viewport tests and one desktop viewport test.
- Mock speech synthesis in tests and verify calls rather than awaiting audible output.
- Mock IndexedDB if a unit test must isolate domain logic, while retaining one real-browser IndexedDB integration suite.

## 10. Testing and Quality Gates

Before any feature is marked complete:

1. Add or update domain unit tests.
2. Add component tests for user-visible states.
3. Add Playwright coverage for the complete workflow.
4. Run formatting, lint, unit tests, build, and relevant E2E tests.
5. Verify mobile viewport usability.
6. Verify local persistence and offline reload.
7. Inspect PDF/text export for missing or incorrectly grouped entries.
8. Confirm no clinical recommendation or diagnosis text was introduced.
9. Confirm no correction history is exposed.
10. Confirm all active timers survive or correctly recover from refresh/background suspension.

Do not mark the app clinically ready without clinical validation. This prototype is for user workflow and software validation, not a substitute for approved local equipment or clinical judgment.

## 11. Clinical and Safety Guardrails

- This app is documentation-only.
- Do not calculate or display emergency treatment thresholds.
- Do not suggest maneuvers, resuscitation interventions, medications, or escalation actions.
- Use no language that claims the app detects fetal distress or diagnoses hemorrhage.
- Keep the shoulder-dystocia and resuscitation screens focused on timing and logging.
- The 911 control must never block access to a visible device call/dialer.
- Clearly label any generated baseline or trend chart as an arithmetic summary of entered counts.
- Add a visible product disclaimer in an appropriate non-emergency area, not a blocking startup dialog.
- Never include real patient data in screenshots, fixtures, demos, or logs.

## 12. Implementation Workflow for the Agent

Follow this process for every task:

1. Read `appidea.txt` and the relevant existing code.
2. Translate requirements into a short implementation plan.
3. Inspect repository conventions before editing.
4. Implement the smallest complete vertical slice.
5. Add the domain model, persistence, UI, and tests in the same change.
6. Run focused tests first, then lint/build, then relevant browser tests.
7. Fix actual errors rather than suppressing TypeScript or tests.
8. Document any browser API limitation discovered during implementation.
9. Do not expand scope into authentication, cloud sync, EHR, or clinical algorithms unless requested.
10. State validation performed and remaining manual checks in the final summary.

### When requirements conflict

- User-facing answers in `appidea.txt` take precedence over the original prose.
- Documentation-only behavior takes precedence over inferred medical functionality.
- Offline reliability and timestamp capture take precedence over decorative UI.
- A browser limitation should be implemented with an explicit fallback, never hidden.
- If a requirement is ambiguous after reviewing `appidea.txt`, search the codebase and ask the user before adding clinical or destructive behavior.

## 13. Definition of Done

A feature is complete only when:

- It is implemented in TypeScript and accessible in the PWA UI.
- It persists locally immediately.
- It works offline after initial app load/install.
- Every repeatable event is represented as a separate timestamped record.
- Corrections replace the visible value with no correction trace exposed.
- Export includes the relevant complete data.
- Timers and chart calculations are tested.
- The UI is usable on a small mobile viewport and desktop viewport.
- The app remains documentation-only and contains no unapproved decision support.
- Build, lint, unit tests, and relevant Playwright tests pass.

## 14. Initial Development Milestones

1. Scaffold the PWA and establish the Dexie schema.
2. Implement session lifecycle and general event controls.
3. Implement timestamp editing/correction and event chronology.
4. Implement shoulder-dystocia timers and maneuver logging.
5. Implement resuscitation timer and actions.
6. Implement PPH record controls and EBL trend entries.
7. Implement 911 confirmation and call-attempt logging.
8. Implement fetal monitoring cycles, skip behavior, contractions, chart, and baseline.
9. Implement PDF/text/print export and export queue.
10. Add offline, mobile, timer recovery, and E2E tests.
11. Conduct usability review and document browser limitations.

## 15. Browser Capability Matrix

The implementation must feature-detect rather than assume:

- IndexedDB: required; show a blocking persistence error if unavailable.
- Service worker: required for installable offline shell; fallback to normal reload/offline cache limitations with an explicit notice.
- Speech synthesis: optional; timers remain visible.
- `window.navigator.share`: optional; fallback to text copy/download.
- Print/PDF: optional browser-specific fallback; offer text export if PDF APIs fail.
- `tel:911`: platform-dependent; log confirmation and attempted call status.
- Haptics: optional and non-blocking.
- Persistent storage: optional; never imply indefinite storage is guaranteed by the browser.

## 16. Reference Sources Used for Technical Decisions

- Vite Getting Started and browser targets: https://vite.dev/guide/
- IndexedDB concepts and browser storage limitations: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
- Dexie local database patterns: https://dexie.org/docs/
- Vite PWA and service worker setup: https://vite-pwa-org.netlify.app/guide/
- Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- Geolocation API and secure-context behavior: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API

Before implementation, verify current package compatibility and APIs against package-specific documentation because web platform and library behavior can change.
