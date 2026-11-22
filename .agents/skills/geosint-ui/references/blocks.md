# Screen → shadcn starting point

Browse the current catalogue at dev time (ui.shadcn.com/blocks, or `pnpm dlx shadcn@<pinned> view`), pin the CLI
version in the PR, and record the block name in the component header comment. Block names below are examples of the
*kind* to look for; pick the closest current one.

| Screen (spec) | Start from | Make it ours |
|---|---|---|
| App shell (001) | A collapsible **sidebar** block with icon-only collapse | Forest `bg-sidebar`; nav = Search, Graph, Map, Timeline, Notes, Audit; case + purpose chip and DUMMY indicator in the header; Ctrl+K command palette (`command` component) |
| Login / case picker (001) | A **login** block (split layout) | Keycloak redirect only (no password form); case picker as a searchable `command` list + "New case" dialog with required purpose |
| Search results (002) | **data table** pattern (TanStack Table) + `command`-style search input | Streaming rows, type chips, virtualised list, ConfidenceBadge + DummyBadge per row, compact density |
| Entity detail (002) | `sheet` (side panel) + `tabs` + `card` | Header with type icon, confidence popover (signals), attributes table, SourceList, relationships grouped; resolve candidates as compared side-by-side panels |
| Link chart (003) | Full-bleed canvas + floating `toolbar` (`toggle-group`, `slider`) + `sheet` | Toolbar on `bg-popover shadow-elevation-3`; legend panel; truncated banner as `alert` |
| Map (004) | Full-bleed map + layer panel (`accordion`/`collapsible`, `switch`, `slider`) | Date slider, swipe compare handle in amber, heat legend from `--heat-*` tokens |
| Timeline (005) | **chart** block area + `toggle-group` for bucket/timezone | ECharts themed from tokens; overlap bands in `highlight` at low alpha |
| Cases list / workspace (006) | **dashboard** block (cards + table) | Two-layer layout (canvas + panels), pinned entities by type, notes editor, activity feed |
| Export wizard (006) | `dialog` + stepper pattern | Progress from JobService; prominent `contains_dummy` banner; verify command in mono with copy button |
| Audit view (006) | **data table** + filter bar | Hash values in mono, truncated with copy; CSV export with cap warning |
| Admin source modes (006) | `card` list + `switch` + `alert-dialog` | Reason textarea required before confirm |
| Empty / error states (all) | `empty`-style pattern | Says what happened and what to do next, in the interface's voice; never apologetic, never vague |

Components every view uses (build once in `src/components/`, issue 002/01 owns them):
`ConfidenceBadge`, `DummyBadge`, `IndicatorLabel`, `SourceList`, `EntityTypeIcon`, `LoggedMark`, `CopyableId`.
