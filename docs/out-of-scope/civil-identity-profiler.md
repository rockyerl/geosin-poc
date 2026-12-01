# Civil identity & anonymous deep profiler

Entity resolution merge/unmerge workflows, civil subscriber/vehicle record lookups (`RecordsService/LookupPhone`, `/LookupVehicle`), and **anonymous deep profiling** (social-media `@handle` tracking, cross-platform account correlation, stylometry writing fingerprints, face biometrics, personal phone/EXIF device stalking, and 7×24 account posting-hour behavioral profiling) are excluded from this repository and separated into a dedicated profiling project.

## Why this is out of scope

This platform is a **tactical & strategic GEOSINT (Geospatial Intelligence) Common Operational Picture** built around seven core geospatial intelligence layers:
1. Multi-sensor imagery & remote sensing (Optical VHR/multispectral, SAR, UAV orthophoto, SWIR/TIR thermal)
2. Elevation & terrain analysis (DEM/DTM/DSM, contour/slope/aspect/hillshade, Viewshed/LOS, Cross-Country Mobility)
3. Foundation geospatial vectors (admin/maritime/AOR/AOI boundaries, transport/bridges/airstrips/DZ, hydrography/fording sites, building footprints)
4. National vital objects (`Obvitnas`), logistics/medevac, and government/border defense installations
5. Tactical SIGINT & automated tracking feeds (BTS cell sectors & GSM checkposts, maritime AIS, aviation ADS-B, Blue Force & Red Force plotting)
6. Human geography (ethno-linguistic/clan dynamics, historical conflict/incidents & smuggling routes, IDP camps & neutral/safe zones)
7. Meteorology & oceanography (`METOC`: tactical wind/cloud/visibility/rain & tides/waves/currents/landing beach morphology)

De-anonymizing individual social-media personas belongs to a separate OSINT/HUMINT deep-profiling product. Keeping it out of `geosint-web` ensures clean operational focus across Map, Search, Link Chart, and Timeline.

## Prior requests

- 002/02: "Resolve candidates, merge and unmerge, records lookups, rename"
- 007/01: Remove anonymous account deep profiling (`personas`, `@handle` accounts, personal device EXIF, stylometry/face signals, 7×24 account posting-hour grid) in favor of the 7-layer GEOSINT tactical workstation.
