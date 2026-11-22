# Plan 003: Link chart

1. A `GraphCanvas` wrapper around Cytoscape with a typed element model mapped from `EntityNetwork`. Incremental merge of expansions (no full re-layout).
2. Stylesheet driven by theme tokens. Icons are bundled SVGs.
3. Toolbar: depth, type filter, confidence slider, layout menu, path, co-activity, export.
4. Persistence: layout JSON (positions plus visible element IDs) saved through CaseService.
5. A perf harness page with a synthetic 2 k/5 k graph. Measure FPS during drag and zoom.
