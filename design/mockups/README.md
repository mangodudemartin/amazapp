# Birth Event Documentation App — UI/UX Mockups

These static SVG mockups document the intended end-to-end prototype experience. They are intentionally high-contrast, one-handed, and focused on immediate event capture.

## Interactive HTML prototype

- Open `index.html` in this folder to use a clickable mockup with working navigation, timers, logs, and in-memory fake data.
- The prototype is browser-only and does not use IndexedDB or any backend/database.

## Included screens

1. `01-session-home.svg` — session overview and quick-event controls
2. `02-fetal-monitor.svg` — neutral fetal-heart-tone cycle, count controls, baseline, chart, and contractions
3. `03-fetal-count-red.svg` — final-second/red count-complete state and Skip
4. `04-shoulder-dystocia.svg` — persistent elapsed timer and start/end maneuver controls
5. `05-resuscitation.svg` — resuscitation timer and timestamped actions
6. `06-pph.svg` — PPH onset presets, running EBL, uterine tone, and fixed medications
7. `07-contractions.svg` — contraction start/stop and timeline
8. `08-export.svg` — PDF, text, print, and export queue
9. `09-911-confirmation.svg` — 911 confirmation and call logging context
10. `10-correction.svg` — timestamp/value replacement with no visible correction history

## Design decisions

- 390 × 844 phone-first artboards; responsive layouts should retain these proportions and scales.
- Minimum critical controls: 48 px; preferred emergency controls: 64 px.
- Local 24-hour timestamps; no timezone text on primary screens.
- Active timers remain visible outside scroll areas.
- Repeated event presses create new entries.
- Corrections replace values and expose no prior or hidden audit history in UI/export.
- The application is documentation-only; charts are labeled as arithmetic summaries, not clinical diagnosis.
- SVG assets require no external fonts or runtime assets.

## Browser limitations to validate

- `tel:911` behavior varies by operating system and browser.
- Speech synthesis availability varies on iOS and desktop browsers.
- Web Share availability varies; text copy/download and print/PDF are required fallbacks.
- IndexedDB retention is subject to browser storage policies and device recovery/export constraints.
