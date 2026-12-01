# Test cases 004

| ID | Case | Expected | Pass |
|---|---|---|---|
| TC-001 | Load map, OSM test requests intercepted | OSM basemap renders; no external requests other than OSM tile URLs | [x] |
| TC-002 | Pick scene date | Satellite tiles render | [x] |
| TC-003 | Run DetectChange | Progress, then polygons | [x] |
| TC-004 | Select narrative | Heatmap updates, legend correct | [x] |
| TC-005 | Brush timeline | Map layers filter to range | [x] |
| TC-006 | Scenario A | Planted event in top 3 correlations | [x] |
| TC-007 | Load map | OSM raster source loads beneath analytical overlays | [x] |
| TC-008 | External map requests | OSM tiles are intercepted in tests; no other external origin is requested; attribution is visible | [x] |
| TC-009 | OSM request policy | CSP permits only the OSM tile origin and Referer is origin-only | [x] |
