# Data visualisation: graph, map, timeline, charts

Read colours at runtime from CSS variables (`getComputedStyle(document.documentElement).getPropertyValue("--entity-person")`)
and re-read on theme change, so Cytoscape, MapLibre/deck.gl and ECharts follow light/dark without duplicated hex.

## Entity types: colour + icon + shape (never colour alone)
| Type | Token | lucide icon | Cytoscape shape |
|---|---|---|---|
| PERSON | `--entity-person` | `User` | ellipse |
| ACCOUNT | `--entity-account` | `AtSign` | round-rectangle |
| DEVICE | `--entity-device` | `Smartphone` | round-diamond |
| LOCATION | `--entity-location` | `MapPin` | round-triangle |
| EVENT | `--entity-event` | `CalendarClock` | star |
| MEDIA | `--entity-media` | `Image` | rectangle |
| NARRATIVE | `--entity-narrative` | `MessagesSquare` | round-hexagon |

Node label: IBM Plex Sans Condensed 500, 11–12 px, `--foreground` with a `--background` text halo for legibility
over edges. Selected node: amber (`--highlight`) ring + `shadow-elevation-2` equivalent glow; neighbours stay full
strength, others dim to 35 %.

## Confidence
| Band | Score | Edge | Node border | Badge |
|---|---|---|---|---|
| High | ≥ 0.8 | solid, 2 px, `--confidence-high` | solid | filled |
| Medium | 0.5–0.8 | solid, 1.5 px, `--confidence-medium` | solid | outline |
| Low | < 0.5 | dashed, 1 px, `--confidence-low`, 60 % opacity | dashed | outline + "low" text |

Always show the number on hover/focus and the method + signals in the popover. Indicators (stylometry, faces,
coordination) add the "indicator" label regardless of score.

## Map
- Layer order (bottom → top): basemap → satellite raster → change polygons → H3 heatmap → clusters → events →
  selection → AOI drawing.
- Heatmap: `--heat-1` … `--heat-6` (sequential), opacity scaled by mean confidence; legend always visible with
  counts. Dark mode uses the inverted ramp from `theme.css`, so hot stays bright.
- Change detection: `--change-vegetation-loss`, `--change-built-up-gain`, `--change-water`, plus hatch pattern
  for colour-blind safety.
- Basemap style: muted (roads and labels low contrast) so data layers carry the colour. Separate light and dark
  basemap styles from the same PMTiles.

## Timeline and charts (ECharts)
- Build one ECharts theme object from the tokens (`--chart-1..5`, `--border`, `--muted-foreground`,
  `--font-sans`) and register it for light and dark.
- Hour-of-week grid: sequential primary ramp (light → `--confidence-high`), timezone label always visible.
- Overlap windows: `--highlight` at 20 % alpha bands behind the lanes.
- Gridlines: `--border`; axis labels: `--muted-foreground`, tabular numbers.

## Legends
Every graph, map and chart has a legend with the encoding explained in words (i18n), including what dashed lines
and dim nodes mean.
