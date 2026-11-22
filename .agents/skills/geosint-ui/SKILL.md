---
name: geosint-ui
description: Design and build GEOSINT analyst screens that read as a precise intelligence workstation, not a flat template. Use for any UI work in geosint-web - new views, components, shadcn blocks, theming, light/dark, graph/map/timeline styling, data visualisation, empty/error states, or a design review before a PR.
---

# GEOSINT UI

The client benchmarks this product against Palantir Gotham, IBM i2 and Maltego. Analysts sit in front of it for
hours, often in a dim room, comparing evidence. The design must feel **precise, calm and dense**, with depth that
guides the eye. Flat, card-chopped SaaS screens fail this brief.

**Mode: Operate.** Success = an analyst finds, compares and decides faster. Ambition shows as precision: hierarchy,
density, legible data, and a few deliberate signature moments. Not decoration.

## Read first (every UI task)
1. [docs/design/design-system.md](../../../docs/design/design-system.md): palette, tokens, fonts, rules.
2. [src/styles/theme.css](../../../src/styles/theme.css): the only source of colour, radius, elevation, motion.
3. The issue's spec, plus `references/blocks.md` (screen → shadcn block) and `references/data-viz.md` when the
   screen shows entities, maps, graphs or charts.
4. For general aesthetic judgement, the `frontend-design` skill. **This skill wins where they differ.**

## Identity: "forest and amber command room"
- **Forest** (primary) carries the brand: the sidebar, primary actions, confidence-high, selection rings.
- **Amber** (highlight) marks *attention*: the current selection on map and graph, search hits, the thing the
  analyst is looking at right now. Use it sparingly; if everything is amber, nothing is.
- **Neutral layers** carry structure. Status colours (danger, warning, success, info) only mean status.
- Dark is the command-room default (web spec 001 FR-002); light is first-class, not an afterthought.

## Depth: how to avoid flat UI
Use these levers together. One lever alone looks flat; all of them at full strength looks noisy.
1. **Surface layers.** `bg-background` (canvas) → `bg-card` (panels) → `bg-popover` + `shadow-elevation-3`
   (floating). Inset areas (filters, code, wells) use `bg-surface-inset`. Every screen has at least two layers.
2. **Elevation by role, not by habit.** `shadow-elevation-1` on resting panels, `-2` on hovered/draggable items
   and sticky headers, `-3` only for menus, popovers, dialogs, the command palette. Never the same shadow on
   every card.
3. **Radius hierarchy.** `rounded-sm` badges/inputs, `rounded-md` buttons/menus, `rounded-lg` panels,
   `rounded-xl` dialogs/sheets. Dense table cells: `rounded-xs` or none.
4. **Typographic hierarchy.** One family (IBM Plex Sans) with clear steps: page title 20/600, panel title 15/600,
   body 14/400, meta 12/500 in `text-muted-foreground`, tertiary 12 in `text-subtle-foreground`. Numbers in
   tables are tabular. Condensed for dense tables and graph labels. Mono only for hashes, IDs, coordinates.
5. **Density with rhythm.** 4 px grid. Compact rows (32 px) in data tables, comfortable (40 px) in forms.
   Group with spacing first, dividers second, boxes last.
6. **Colour with purpose.** Most pixels are neutral; colour encodes entity type, confidence, status or attention.
7. **Data is the hero.** The graph, map and timeline get the space; chrome recedes (thin headers, collapsible
   side panels, the sidebar collapses to icons).
8. **Motion answers actions.** Panels slide 180 ms `ease-out-quart`; graph expansion animates new nodes in
   from their parent; no entrance animations on page load; reduced motion respected (base layer does it).

## Rules (lint enforces some; review enforces all)
- **Semantic tokens only in components:** `bg-card`, `text-muted-foreground`, `border-border`, `bg-dummy`,
  `text-entity-account`. Never primitives (`bg-neutral-100`, `text-primary-500`), never hex, never arbitrary
  values. Biome blocks raw Tailwind palette colours, arbitrary values and dynamic class strings
  (`noTailwindRawColors`, `noTailwindArbitraryValue`, `useTailwindStaticClassStrings`). Our own primitive names
  (`primary-*`, `auxiliary-*`, `danger-*` …) aren't known to the linter: reviewers reject them in components.
- **New colour need?** Add a semantic token to `theme.css` (light *and* dark) and document it in the design
  system. Never inline.
- **`cn()` from `@/lib/utils`** for conditional classes; `cva()` for variants. No `clsx`/`tailwind-merge` imports.
- **Both themes, every time.** Check light and dark before calling a screen done. Contrast: text ≥ 4.5:1,
  UI marks and input borders ≥ 3:1 (the tokens already satisfy this; don't fight them).
- **Never colour alone.** Entity type = colour + icon + shape. Confidence = number + visual weight. Status =
  colour + icon + text.
- **Platform badges are non-negotiable:** `DummyBadge` wherever dummy data appears, "indicator" label on
  stylometry/face/coordination results, `ConfidenceBadge` + `SourceList` on every fact, a subtle "logged"
  mark on audited actions (records lookups, exports, downloads).
- **i18n:** Indonesian (default) runs ~25–35 % longer than English. Layouts must survive it: no fixed-width
  buttons, truncate with tooltip, test both languages.
- **Offline:** no external fonts, icons, images or tiles. Icons from `lucide-react` (bundled).

## State
- **Server state:** TanStack Query (via Connect-Query). Query keys come from the RPC; never copy server data
  into Zustand. Use `staleTime` per view, invalidate after mutations (merge, pin, label).
- **Client state:** Zustand, one small store per concern: `case-session` (case, purpose), `selection-bus`
  (selected IDs + time range shared by graph, map, timeline), `preferences` (theme, density, language,
  timezone display). Use selectors (`useStore(s => s.x)`) to avoid re-render storms on the graph and map.
- **Persistence:** only `preferences` may persist, and only through `@/lib/preferences` (Biome blocks
  `localStorage` elsewhere). Tokens, case data and query results never persist.

## shadcn blocks
Start from a block when one fits (`references/blocks.md`), then make it ours: replace its colours with our
semantic tokens, apply the radius/elevation hierarchy, wire i18n, add the platform badges. A block used as-is
looks like every other shadcn app; that is the flat look we are avoiding.
- Add with the shadcn CLI at dev time (`pnpm dlx shadcn@<pinned> add <block>`); the code is copied into
  `src/components/ui` or the feature folder and runs fully offline.
- Generated `src/components/ui/**` follows shadcn style (Biome relaxes a few rules there). Feature code does not.

## Workflow for a screen
1. **Plan (short):** the analyst's job on this screen, the primary object, the 3 most important pieces of
   information, the one signature moment (e.g. the graph expansion, the satellite swipe). ASCII wireframe.
2. **Pick blocks/components;** list which tokens carry hierarchy.
3. **Build in mock mode** with realistic fixture data (long Indonesian names, 2 k-node graphs, empty and error
   states, DUMMY data present).
4. **Look at it:** `playwright-cli` screenshots at 1920×1080 and 1366×768, **light and dark**, `id` and `en`.
   Fix everything one look shows before looking again.
5. **Review:** run `references/review.md`. Attach the light and dark screenshots to the PR.

## Bans (instant rejection)
- Identical rounded cards with the same soft shadow as the whole layout.
- Gradient washes or glassmorphism as decoration.
- All-caps eyebrow labels above every heading; `→` appended to buttons; numbered markers on non-sequences.
- A single bright green accent on near-black as the only colour idea.
- Colour-only encoding; low-contrast grey-on-grey text; placeholder text as labels.
- Hiding confidence, sources or the DUMMY badge to "clean up" a screen.
