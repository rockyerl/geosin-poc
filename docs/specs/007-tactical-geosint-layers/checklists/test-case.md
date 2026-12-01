# Test Cases: Spec 007

| ID | Requirement | Test description | Layer | Pass |
|---|---|---|---|---|
| TC-701 | FR-001 | Fixture DB and UI contain zero `@handle` social-media accounts, zero forbidden PII keys, and no anonymous posting-hour profiling grid | Unit + E2E | [x] |
| TC-702 | FR-002 | Map switches across Layer 1 remote-sensing modes (`Optik`, `SAR`, `UAV`, `SWIR/TIR`), spectral presets, Before/After swipe, and AI change/thermal detection | Unit + E2E | [x] |
| TC-703 | FR-003 | Layer 2 terrain analysis computes deterministic Viewshed/LOS visibility sectors from observation posts and Cross-Country Mobility (`GO`/`SLOW-GO`/`NO-GO`) speeds | Unit | [x] |
| TC-704 | FR-004, FR-005 | Toggling Layer 3 (Foundation Vectors: AOR, bridges, airstrip, DZ, rivers/fording, settlements) and Layer 4 (`Obvitnas`, Medevac, `Pos Pamtas`) renders features on the map and opens tactical attributes in the inspector | Unit | [x] |
| TC-705 | FR-006 | Layer 5 renders BTS directional azimuth cones & GSM checkposts, maritime AIS & aviation ADS-B tracks, and BFT/Red Force units with infiltration routes | Unit + E2E | [x] |
| TC-706 | FR-007 | Layer 6 renders demographic/clan zones, conflict incidents, smuggling corridors, and IDP/safe zones alongside H3 density & event correlation | Unit | [x] |
| TC-707 | FR-008, FR-009 | Layer 7 METOC weather/oceanography overlays render on the map and the 48-hour METOC operational window matrix shifts timezones (`UTC`/`WIB`/`WITA`/`WIT`) on the Timeline | Unit + E2E | [x] |
| TC-708 | FR-009 | Switching to English (`en`) translates the shell, 7-layer Map dock, and Case Picker with zero leftover Indonesian text; OSM tile requests are intercepted and no other external origin is requested | E2E | [x] |
| TC-709 | FR-002 | With WebGL enabled, switching sensor modes and optical presets updates a visible, georeferenced MapLibre raster layer while preserving its visibility and opacity controls | Unit + browser | [x] |
