# Plan 002: Entity search and detail

1. Search uses Connect server-streaming with an incremental list (virtualized with TanStack Virtual).
2. A `ConfidenceBadge` component, reused everywhere: score bar, method label, signals popover. A `SourceList` component with a raw-view link.
3. Detail route with tabs (Overview, Sources, Relationships, Records, History).
4. Resolve/Merge dialog: candidate cards with signals and a mandatory reason textarea.
5. Fixtures: the Scenario B persona chain in mocks.
