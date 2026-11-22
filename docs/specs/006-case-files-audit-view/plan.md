# Plan 006: Case files and audit view

1. Case routes and components. Notes editor with markdown preview (sanitized rendering, no raw HTML).
2. Export wizard using the jobs pattern. Snapshots from the graph (Cytoscape png/svg) and map (MapLibre `getCanvas`) attached as files in the request.
3. Audit table: TanStack Table with server-side filters and pagination. CSV export is client-side from the fetched pages (capped and warned).
4. Role guards from token roles. The server enforces as well (core spec 002).
