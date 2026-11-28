# Implementation log: 005 timeline view

## 2026-11-28: issue 01 (multi-entity lanes, 7x24 timezone grid, overlap windows, time brushing, bucket drill-down)

- **TimelineService mock (`src/mocks/services/timeline.ts`):** Implemented `GetTimeline` bucket aggregation (`300s`, `3600s`, `86400s`), 168-slot UTC `hourOfWeekHistogram` generation, and `OverlapWindow` detection across `>= 2` active entities.
- **TimelineView & HourOfWeekGrid (`src/features/timeline/`):** Built multi-entity lanes with `--highlight` overlap bands, `UTC / WIB / WITA / WIT` client-side histogram rotation (`shiftHourOfWeekHistogram`), overlaid ground event markers, `< 300 ms` debounced time brushing onto `useSelectionBus`, and bucket drill-down event inspector.
