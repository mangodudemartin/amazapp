# Birth Documentation Design System

## 1. Purpose

A one-handed, browser-first documentation interface for time-sensitive birth workflows. The system optimizes for recognition, reach, and reliable event entry—not decoration. Every screen should answer three questions in order:

1. **Where am I?** A short, stable screen title.
2. **What is the current state?** A timer, total, or monitoring status.
3. **What can I do next?** One clear primary action and a small set of labeled secondary actions.

## 2. Core layout

### Viewport

- Target the 390 × 844 mobile artboard; scale upward without changing hierarchy.
- Keep the primary workflow inside one viewport. Page scrolling is not used on workflow screens.
- Put the screen heading first, current state second, actions third, and optional history last.
- Reserve the lower area for the primary next-step action when safety and workflow require it.

### Grid

- Mobile content width: 100%, with 16 px outer padding and 12 px internal spacing.
- Main actions: 2-column grid.
- Dense numeric choices: 5 or 6 columns at a minimum 48 px target width.
- Shoulder dystocia uses three maneuver rows with two maneuver cards per row.

### Session log

- Every workflow screen ends with the shared session log; omission is not allowed.
- The log is the flexible final region: it consumes all remaining usable viewport space after fixed controls.
- Its content scrolls independently with `overflow-y: auto`; the workflow itself never scrolls.
- Show newest entries first and load older entries incrementally as the user approaches the bottom (infinite scroll).
- Preserve scroll position while recording new events; no entry limit or visible “latest 3” truncation is permitted.
- Keep the log heading, neutral border, and chronological rows visually secondary to active workflow controls.

## 3. Typography

Use the native system font stack (`system-ui`) for fast loading and familiar rendering. Monospaced elapsed values use `ui-monospace`.

| Role | Mobile size | Weight | Use |
|---|---:|---:|---|
| Eyebrow | 12 px | 750 | Category label |
| Screen title | 22 px | 800 | One-line task title |
| Section label | 12 px | 800 | Uppercase, short label |
| Primary control | 15–17 px | 750 | Immediate actions |
| Body / status | 13–14 px | 600 | Supporting text |
| Timer | 44–56 px | 850 | Current elapsed state only |
| Numeric controls | 18 px | 800 | Fast number entry |

Avoid redundant instructions. Text in controls must state the result: “Baby born,” “Start,” “End,” or “Skip.”

## 4. Color

Color supports state; labels and shapes always carry the meaning too.

| Token | Value | Meaning |
|---|---:|---|
| `--ink` | `#17211D` | Main text and primary actions |
| `--muted` | `#5F6D66` | Supporting text |
| `--surface` | `#F5F6F2` | App canvas |
| `--panel` | `#FFFFFF` | Cards and controls |
| `--line` | `#D9E1DC` | Boundaries |
| `--critical` | `#B63C2A` | Emergency / stop |
| `--active` | `#C95724` | Active urgent workflow |
| `--success` | `#247953` | Confirmed / locally saved |
| `--focus` | `#3C6FD0` | Keyboard focus |

Do not use multiple saturated warning colors on one screen. Shoulder dystocia, resuscitation, and PPH each have one restrained state color plus neutral controls.

## 5. Controls

- Minimum target: 48 × 48 px; preferred workflow controls: 56–64 px.
- Corners: 14 px for controls, 18 px for compact cards, 22 px for state panels.
- Space between independent controls: 10–12 px.
- One primary dark or colored action per active workflow.
- White secondary actions use a 1 px neutral border and no shadow.
- Press feedback: a 100 ms translate/brightness response; never open an intrusive success dialog.
- Use a 3 px `--focus` outline with 2 px offset.
- Select controls: 52–56 px minimum height, 14 px corners, white surface, 1 px `--line` border, 14 px bold text, and a custom chevron. Use 14 px side padding plus 42 px on the chevron side, and keep the 3 px `--focus` outline. Pair related selects with compact labels and display the selected result in the same high-contrast style as action controls.

## 6. Active state panel

Timers and running totals use a single horizontal or compact block containing:

- a state label;
- the numeric value;
- one brief status sentence;
- an always-visible stop or transition action.

Elapsed timers derive from persisted timestamps, not visual tick counts. The visual design must continue to expose the timer if supporting panels are changed or dismissed.

## 7. Shoulder dystocia pattern

1. Header: “Shoulder dystocia” and current local clock.
2. State strip: “Head born · body not born,” elapsed time, and **Baby born** as the single large transition.
3. Maneuver grid: six two-column cards. Each card contains one maneuver name and two clearly ordered controls: **Start** and **End**. **End** also records a one-press fallback if no start exists.
4. Active-event line: only the currently running maneuver or “No maneuver active,” rather than a large log.
5. The design intentionally avoids a nested card around every group, long helper copy, and equal visual emphasis between Start/End and Baby born.

## 8. Content patterns by workflow

- **Session home:** repeatable event actions first; active workflows second; 911 always visibly separate.
- **Resuscitation:** timer and STOP control remain outside action history; STOP must be visually unmistakable.
- **PPH:** running EBL remains visible with one-tap additions; related preset controls are grouped, not individually boxed.
- **FHT:** the 5-second state, 6–16 count grid, Skip, and contraction controls fit without obscuring each other. The final-second state uses red plus explicit “Enter count” text.
  - Display numeric recorded counts as a chronological full-width column chart.
  - Do not display a trendline or histogram.
  - Skips create no chart point and do not affect the baseline arithmetic.
  - Baseline remains a documentation-derived calculation, never a clinical classification or recommendation.
- **Contractions:** display completed start/stop durations as chronological columns and show the latest start-to-start interval. Do not display a trendline or histogram; do not classify or recommend.
- **Export / corrections:** compact, task-oriented controls; explain replacement behavior in one sentence.

## 9. Accessibility

- Do not rely on color alone. Pair state colors with verbs and status text.
- Use semantic buttons, visible focus, and readable contrast.
- Keep controls in visual and DOM order.
- Respect reduced motion.
- Support large-text zoom by allowing taller controls while preserving action order.

## 10. Exclusions

Do not add decorative illustrations, clinical thresholds, protocol guidance, diagnostic labels, or histories of corrected values. Avoid gradients, glass effects, floating action buttons, and dense dashboard chrome.

````