# Plan 005: Timeline view

1. ECharts: custom lanes series plus `dataZoom` brush. A heatmap series for the hour-of-week grid.
2. Timezone shift applied client-side on the 168 buckets (rotate by offset hours).
3. Selection bus integration with a debounce (100 ms).
4. Event overlay using markLine/markPoint from the events store.
