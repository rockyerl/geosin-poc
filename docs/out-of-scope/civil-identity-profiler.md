# Civil identity profiler and restricted records lookup

Entity resolution merge/unmerge workflows driven by stylometry or face indicators, phone/vehicle civil record lookups (`RecordsService/LookupPhone`, `/LookupVehicle`), and manual entity label overrides are excluded from the satellite-led GEOSINT proof of concept.

## Why this is out of scope

The proof-of-concept brief focuses strictly on satellite-backed geospatial intelligence and open-data big-data/AI correlation: mapping concentrations of accounts spreading a shared narrative in a geographic area, correlating those clusters with ground events, time windows, satellite imagery changes, and actor networks (benchmarked against Palantir Gotham, Maltego, IBM i2 Analyst's Notebook, QGIS + AI modules, and Google Earth Engine).

Civil identity de-anonymization and restricted subscriber/vehicle record lookups belong to a separate profiler workflow that is not part of this proof scope. Dropping them keeps the analyst interface focused on the four core analytical surfaces: Map + Satellite, Entity Search + Detail, Link Chart, and Timeline.

## Prior requests

- 002/02: "Resolve candidates, merge and unmerge, records lookups, rename"
