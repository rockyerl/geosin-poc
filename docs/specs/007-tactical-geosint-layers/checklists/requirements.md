# Requirements Checklist: Spec 007

## Spec quality
- [x] Every requirement (`FR-001`–`FR-009`) is unambiguous, offline-capable, and mapped to `TC-7xx` test cases.
- [x] Stays within `geosint-web` scope (`CLAUDE.md` §2): vendored `.proto` files untouched; all network calls stay on the mock/gateway Connect transport and local `/assets/` paths.
- [x] Neutral naming (`ADR-0007`) and zero PII/restricted-record keys enforced.
- [x] Full `id` + `en` localization with zero leftover Indonesian text in English mode.

## Delivery
- [x] FR-001 Anonymous deep profiling removed (`personas`, `@handle` accounts, `HourOfWeekGrid`).
- [x] FR-002 Layer 1 Imagery (`1a` Optical, `1b` SAR, `1c` UAV, `1d` SWIR/TIR) implemented.
- [x] FR-003 Layer 2 Terrain (`2a` DEM, `2b` Contour/Slope/Viewshed LOS, `2c` CCM) implemented.
- [x] FR-004 Layer 3 Foundation Vectors (`3a` Borders/AOR/AOI, `3b` Transport/Bridges/DZ, `3c` Hydrography/Fording, `3d` Buildings) implemented.
- [x] FR-005 Layer 4 Vital Infrastructure (`4a` Obvitnas, `4b` Logistics/Medevac, `4c` Command/Pos Pamtas) implemented.
- [x] FR-006 Layer 5 SIGINT & Tracking (`5a` BTS Azimuth/Checkpost GSM, `5b` AIS/ADS-B, `5c` BFT/Red Force) implemented.
- [x] FR-007 Layer 6 Human Geography (`6a` Clan/Demographics, `6b` Conflict/Smuggling, `6c` IDP/Safe Zones) implemented.
- [x] FR-008 Layer 7 METOC (`7a` Tactical Weather, `7b` Oceanography/Landing Beach) implemented.
- [x] FR-009 Search, Link Chart, Timeline, and `id`/`en` locales aligned and verified.
