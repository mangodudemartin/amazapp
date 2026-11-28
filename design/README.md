# Birth Documentation Design

This folder contains the current visual system and interactive design reference for the birth-event documentation PWA.

## Start here

1. Read [`../appidea.txt`](../appidea.txt) for approved product behavior.
2. Read [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) for the design tokens, layouts, controls, and workflow patterns.
3. Open [`mockups/redesign.html`](./mockups/redesign.html) in a browser for the canonical interactive prototype.
4. Treat [`mockups/README.md`](./mockups/README.md) as the screen and interaction inventory.

`mockups/OLD/` is historical material. It is not the current source of truth and should not be used to create production screens.

## Current design review

The redesign uses a 390 × 844 phone-first canvas with a fixed workflow navigation row, stable heading, independent session-log scrolling, and one-handed controls. It covers:

- repeatable birth-event entry and 911 separation;
- shoulder-dystocia timing, maneuver entry, and birth transition;
- resuscitation timing and action logging;
- PPH EBL additions, uterine assessment, and fixed medication presets;
- five-second FHT monitoring, counts, Skip, baseline, and chart;
- contraction timing and arithmetic frequency/duration display;
- local export and replacement-only corrections.

The prototype is a visual and interaction aid, not a production implementation. It intentionally uses in-memory fake data.

## Requirements that are not yet represented completely

Use `DESIGN_SYSTEM.md` and `appidea.txt` to close these prototype gaps during implementation:

- IndexedDB persistence and refresh/background recovery;
- an always-visible global active-timer region across routes;
- distinct maneuver `Start` and `End` controls plus one-press fallback metadata;
- PPH onset, placenta delivered/not confirmed, and finalized fixed medication details;
- FHT count entry gated until the five-second cycle completes;
- latest monitoring-period baseline and contraction marks aligned to FHT timestamps;
- real local PDF/print, text share, and persisted export-queue states;
- removal of correction-screen permanent deletion unless separately approved;
- feature-detected speech, haptics, offline status, call behavior, and persistence errors.

## Implementation handoff

Production UI should translate the prototype into typed React components and use the documented shared layout rather than copying its inline markup. The design system allows route layouts to adapt, but it does not allow clinical behavior, touch target size, persistence sequencing, or correction semantics to be weakened.

Before approving UI work, verify:

- the screen fits the 390 × 844 reference without whole-screen scrolling;
- active timers and critical transitions remain visible while supporting content scrolls;
- controls meet the 48 px minimum target and critical emergency targets are 56–64 px;
- repeat taps create separate records and only an acknowledged IndexedDB write is shown as saved;
- final corrected values drive logs, totals, charts, and exports with no visible correction history;
- charts are labeled as documentation-derived arithmetic only;
- no new diagnosis, threshold, protocol prompt, or treatment recommendation appears.
````