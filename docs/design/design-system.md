# Design system: GEOSINT web

> Owner: web · Created 2026-11-22 (pre-task before web 001/01) · Tokens: [src/styles/theme.css](../../src/styles/theme.css) ·
> Fonts: [src/styles/fonts.css](../../src/styles/fonts.css) · How to apply: `.claude/skills/geosint-ui/` (also `.agents/skills/geosint-ui/`)

## 1. Direction
**Forest and amber command room.** Analysts compare evidence for hours, often in dim rooms, against a benchmark of
Gotham, i2 and Maltego. The UI is precise, calm and dense; depth (surface layers, elevation, type hierarchy) guides
the eye. Forest (primary) carries the brand; amber marks the current focus of attention; neutrals carry structure.
Dark is the default (web spec 001 FR-002); light is fully supported and checked on every screen.

## 2. Palette (client palette, tone-fixed)
The supplied palette is kept. These tones were fixed (luminance must fall from 50 to 900; text must meet WCAG AA):

| Token | Supplied | Now | Why |
|---|---|---|---|
| neutral-600 | #4b4b4b | **#6b6b6b** | Closes the gap 500→700; tertiary text on white now 5.33:1 (was 3.28:1 with 500) |
| neutral-700 | #1f1f1f | **#4b4b4b** | 700, 800 and 900 were identical |
| neutral-800 | #1f1f1f | **#2e2e2e** | Same; dark-mode borders |
| neutral-900 | #1f1f1f | #1f1f1f | kept |
| neutral-950 | – | **#141414** (added) | Dark-mode cards |
| primary-800 | #09142e (navy) | **#02332c** | Navy broke the green ramp |
| primary-950 | – | **#011a1a** (added) | Dark-mode sidebar |
| blue-50 | #c9f9fb | **#ecfdfe** | Duplicated blue-100 |
| success-400 | #97d4b4 | **#34c463** | Was lighter than 300 and off-hue |
| info-900 | #032c7c | **#021f5c** | Duplicated info-800 |
| violet-300 / 500 | – | **#b4a3f0 / #7c5cd6** (added) | 7th distinct entity colour (NARRATIVE); the palette had only six usable hues |

Tailwind's default colours are removed (`--color-*: initial`), so only this palette exists. Black is `#0d0c0c`.

## 3. Typography
| Role | Font | Weights | Where |
|---|---|---|---|
| UI / body | **IBM Plex Sans** (variable) | 400, 500, 600 | Everything by default |
| Dense data | **IBM Plex Sans Condensed** | 500, 600 | Dense tables, graph node labels |
| Machine identifiers | **IBM Plex Mono** | 400, 500 | Hashes, IDs, coordinates, request IDs. Never for decorative labels |

Why Plex: designed for technical tools, full Latin coverage for Indonesian, tabular figures, unambiguous `I l 1` and
`0 O` (handles, plates, IDs), a condensed width in the same family, OFL-1.1, and not the default Inter look.
Self-hosted from `@fontsource*` packages (no CDN). The same Plex Sans is compiled into the offline MapLibre glyphs.

Scale (px / weight): page title 20/600 · panel title 15/600 · body 14/400 · dense table 13/400 · meta 12/500
(`muted-foreground`) · tertiary 12/400 (`subtle-foreground`). Line length ≤ 80 characters in prose.

## 4. Semantic tokens (use these, never primitives)
| Group | Tokens |
|---|---|
| Surfaces | `background` (canvas) · `card` (panels) · `popover` (floating) · `surface-inset` (wells, filters) |
| Text | `foreground` · `muted-foreground` (secondary) · `subtle-foreground` (tertiary) |
| Brand | `primary` / `primary-foreground` · `accent` / `accent-foreground` |
| Focus | `ring`: neutral, high contrast (light neutral-800, dark neutral-200), see §5a |
| Attention | `highlight` / `highlight-foreground` · `highlight-text` |
| Status | `destructive` · `success` · `warning` · `info` (each with `-muted` background) |
| Platform | `dummy` / `dummy-foreground` / `dummy-border` · `indicator` / `indicator-foreground` |
| Structure | `border` (decorative) · `input` (form borders, ≥ 3:1) |
| Sidebar | `sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-accent`, `sidebar-border`, `sidebar-ring` |
| Data | `entity-{person,account,device,location,event,media,narrative}` · `confidence-{low,medium,high}` · `heat-1…6` · `change-{vegetation-loss,built-up-gain,water}` · `force-{blue,red}` · `terrain-{go,slow,nogo}` · `chart-1…5` |
| Elevation | `shadow-elevation-1` (resting) · `-2` (hover, sticky) · `-3` (floating) |
| Radius | `rounded-xs` · `-sm` (badges, inputs) · `-md` (buttons) · `-lg` (panels) · `-xl` (dialogs) |
| Motion | `--duration-fast/base/slow`, `--ease-out-quart`, `--ease-in-out-cubic`; reduced motion respected globally |

Contrast (checked 2026-11-22): every text pair ≥ 4.5:1, every UI mark and input border ≥ 3:1, in both themes.
Examples: light body 15.8:1, light tertiary 5.3:1, light DUMMY badge 5.9:1, dark muted 11.0:1, dark primary 9.7:1.

## 5. Theme switching
- `html.dark` class (Tailwind `@custom-variant dark`). Preference: `system` | `light` | `dark`, default `dark`.
- Stored only via `@/lib/preferences` (Zustand `persist`).
- No flash, CSP-safe (no inline scripts): `index.html` ships `<html class="dark">`, so dark needs no JS; a same-origin
  render-blocking `public/theme-init.js` removes `dark` only when the stored preference resolves to light.
- Graph, map and charts read colours from CSS variables at runtime and re-read on theme change.

## 5a. Focus and form-control states
Keyboard focus is **neutral**, not a brand or attention colour (changed 2026-11-23, web 001/01 review):
- Forest on the dark theme is a bright green on near-black (a banned look in the `geosint-ui` skill), and amber
  is shared with `warning`, so a coloured focus would read as brand or as a warning. Colour stays for meaning.
- Form controls step up in luminance: rest `border-input` → hover `border-muted-foreground` → focus a 2px
  `ring` line on the control's own border (`outline-offset: -1px`, same radius, no gap). Set in the `theme.css`
  base layer for `input`, `select` and `textarea`, so components inherit it; it is an outline, so it survives
  forced-colors mode.
- Other focusable elements (buttons, links) keep the 2px `ring` outline with a 2px offset.
- Contrast: focus line vs card about 16:1 (dark) and 13:1 (light).
- The shared `Select` adds `focus-visible:border-ring`, because utilities outrank the base layer and `border-input`
  would otherwise win the cascade.

## 5b. Density
Density is a preference (`compact` default, `comfortable`), applied as `data-density` on `<html>`
(`index.html`, `public/theme-init.js`, `applyDensity`). Three spacing tokens change with it:

| Token | Utilities | Compact | Comfortable | Used for |
|---|---|---|---|---|
| `--spacing-row` | `h-row` | 2rem (32px) | 2.5rem (40px) | list and nav rows |
| `--spacing-control` | `h-control`, `size-control` | 2rem | 2.5rem | inputs, selects, buttons |
| `--spacing-gutter` | `p-gutter`, `gap-gutter` | 1rem | 1.5rem | panel padding |

The override lives in the `theme.css` base layer, a later layer than the `@theme` defaults.

## 6. Enforcement
- **Biome** (`biome.json`): `noTailwindRawColors` (also bans `bg-white`/`bg-black`), `noTailwindArbitraryValue`,
  `useTailwindStaticClassStrings`, `noTailwindLegacyUtilities`, sorted and shorthand classes, `cn`/`cva` aware,
  plus the repo rules (no `clsx`/`tailwind-merge` direct imports, no TanStack Router, no `fetch`/`localStorage`
  outside their wrappers, kebab-case files, feature boundary).
- **Review**: `.claude/skills/geosint-ui/references/review.md` (our own primitive names like `primary-500` aren't
  known to the linter, so reviewers reject them in components).

## 7. Brand mark
`public/favicon.svg`: a forest reticle (`primary-400` stroke) with an amber centre dot. It is also the sidebar and
picker brand image. Presentation attributes only, no `<style>`, so it is CSP-neutral.
