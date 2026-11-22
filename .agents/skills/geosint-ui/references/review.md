# Design review before a PR

Run with screenshots open (light + dark, 1920×1080 + 1366×768, `id` + `en`). Fix, then re-check once.

## Depth and hierarchy
- [ ] At least two surface layers; floating UI uses `shadow-elevation-3`, resting panels don't.
- [ ] Radius follows the hierarchy (badges < buttons < panels < dialogs).
- [ ] The primary object of the screen is obvious within 2 seconds; chrome recedes.
- [ ] Type steps are distinct (title / panel title / body / meta); no more than 4 sizes on one screen.
- [ ] Amber appears only on the current focus of attention.

## Platform rules
- [ ] Every fact shows confidence and source; DUMMY badge visible wherever dummy data appears.
- [ ] Indicator label on stylometry, face and coordination results.
- [ ] Audited actions show the "logged" mark; merges and renames require a reason.
- [ ] Entity type never encoded by colour alone.

## Quality floor
- [ ] Only semantic tokens in feature code (no primitives, hex, arbitrary values); `pnpm lint` clean.
- [ ] Keyboard: every action reachable, visible focus ring, logical order, Escape closes overlays.
- [ ] Contrast holds in both themes (no custom colours introduced).
- [ ] Indonesian strings fit without clipping; long names truncate with a tooltip.
- [ ] Empty, loading (skeletons matching the layout), error and partial (truncated) states designed.
- [ ] Reduced motion respected; no entrance animations on load.
- [ ] No external requests (Playwright offline check passes).

## Copy
- [ ] Actions say what happens ("Merge entities", toast "Entities merged").
- [ ] Errors say what went wrong and what to do; include the request ID for support.
- [ ] Sentence case; no filler; same term for the same thing everywhere.
