# Checklists: geosint-web

## Definition of Done
- [ ] Mapped to a spec; tasks and checklists ticked
- [ ] Works in **mock** and **live** modes
- [ ] Facts show confidence and source. Dummy data shows a DUMMY badge. Stylometry and face results say "indicator".
- [ ] No external network requests (CSP clean, Playwright network assertion green)
- [ ] Keyboard accessible (focus order, shortcuts documented), WCAG AA contrast
- [ ] `pnpm lint` (Biome), `pnpm typecheck`, `pnpm test` (Vitest) green. Playwright for affected flows.
- [ ] No PII or record values in console logs or telemetry
- [ ] Implementation-log, project-state and CLAUDE.md "Last update" updated

## Pull request
- [ ] One issue per PR: branch `<type>/<spec>-<NN>-<slug>` from `development`, PR into `development`, body has `Closes #N` (docs/workflow.md section 5)
- [ ] Conventional Commit, linked spec, screenshot or GIF of the UI change
- [ ] New dependency: licence checked, version meets the register, bundled offline

## Release
- [ ] SemVer tag, static build with hashed assets, container image signed with an SBOM
- [ ] Basemap PMTiles, glyphs and fonts versions recorded

## Demo readiness (client-facing)
- [ ] Scenario A and B walkthroughs run without errors on the local demo machine
- [ ] Empty, loading and error states are designed (no raw stack traces)
- [ ] Dark theme default (command-room look), light theme available
