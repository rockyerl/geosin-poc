# Plan 004: Map with satellite layer

1. `MapView` component: MapLibre with the pmtiles protocol plugin, plus a deck.gl `MapboxOverlay` (interleaved) for analytic layers.
2. A layer manager panel (toggle, opacity, legend) backed by the Zustand store.
3. Satellite: raster source per selected scene/product, plus a swipe compare (two map instances synced, or a clip-path approach).
4. Async job UI for DetectChange via the jobs RPCs, with a progress toast.
5. AOI drawing with a lightweight draw control (maplibre-gl-draw or terra-draw, licence-checked).
