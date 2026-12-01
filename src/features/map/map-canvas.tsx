import { cellToBoundary } from "h3-js";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Entity } from "@/gen/geosint/entity/v1/entity_pb";
import {
  type ActivityCluster,
  type BandPreset,
  type ChangePolygon,
  ChangeType,
  type GeoEvent,
  type HeatmapCell,
} from "@/gen/geosint/geo/v1/geo_pb";
import {
  computeSpotElevationMeters,
  type ImagerySensorMode,
  type SubLayerId,
  type ViewshedAnalysis,
} from "@/lib/tactical-layers";
import {
  CONTOUR_LINES,
  TACTICAL_LINES,
  TACTICAL_POINTS,
  TACTICAL_POLYGONS,
  type TacticalPointFeature,
} from "@/mocks/fixtures/tactical-data";
import {
  COASTLINE_LAND_RING,
  type CorridorBounds,
  DEFAULT_VIEW_BOUNDS,
  DEM_HIGHLAND_RING,
  DEM_PEAK_RING,
  polygonToSvgPoints,
  projectPoint,
  unprojectPoint,
  VIEWBOX_HEIGHT,
  VIEWBOX_WIDTH,
} from "./corridor-basemap";

export interface AoiBox {
  minLon: number;
  minLat: number;
  maxLon: number;
  maxLat: number;
}

export interface MapCanvasProps {
  bounds?: CorridorBounds;
  activeSubLayers: ReadonlySet<SubLayerId>;
  sensorMode: ImagerySensorMode;
  showSatellite: boolean;
  afterTileUrl: string;
  beforeTileUrl: string;
  satelliteOpacity: number;
  bandPreset: BandPreset;
  compareMode: boolean;
  swipePercent: number;
  onSwipeChange: (pct: number) => void;
  viewshed: ViewshedAnalysis;
  showHeatmap: boolean;
  heatmapCells: readonly HeatmapCell[];
  showClusters: boolean;
  clusters: readonly ActivityCluster[];
  selectedClusterId: string | null;
  onSelectCluster: (cluster: ActivityCluster) => void;
  showEvents: boolean;
  events: readonly GeoEvent[];
  highlightedEventId: string | null;
  onSelectEvent: (eventId: string) => void;
  locations: readonly Entity[];
  onSelectLocation: (entityId: string) => void;
  selectedFeatureId: string | null;
  onSelectTacticalPoint: (feature: TacticalPointFeature) => void;
  changePolygons: readonly ChangePolygon[];
  drawingAoi: boolean;
  aoi: AoiBox | null;
  onAoiChange: (aoi: AoiBox) => void;
}

function heatFillVar(count: number, maxCount: number): string {
  const ratio = maxCount > 0 ? count / maxCount : 0;
  if (ratio >= 0.85) return "var(--heat-6)";
  if (ratio >= 0.68) return "var(--heat-5)";
  if (ratio >= 0.5) return "var(--heat-4)";
  if (ratio >= 0.32) return "var(--heat-3)";
  if (ratio >= 0.16) return "var(--heat-2)";
  return "var(--heat-1)";
}

function parsePolygonRings(geojson: string): (readonly [number, number])[] {
  try {
    const parsed = JSON.parse(geojson) as { coordinates?: [number, number][][] };
    return parsed.coordinates?.[0] ?? [];
  } catch {
    return [];
  }
}

function buildSectorConePoints(
  lat: number,
  lon: number,
  azimuthDeg: number,
  spreadDeg: number,
  rangeKm: number,
  bounds: CorridorBounds,
): string {
  const origin = projectPoint(lat, lon, bounds);
  const pts: string[] = [`${origin.x.toFixed(1)},${origin.y.toFixed(1)}`];
  const half = spreadDeg / 2;
  for (let a = azimuthDeg - half; a <= azimuthDeg + half; a += 15) {
    const rad = (a * Math.PI) / 180;
    const endLat = lat + (Math.cos(rad) * rangeKm) / 110.57;
    const endLon = lon + (Math.sin(rad) * rangeKm) / (111.32 * Math.cos((lat * Math.PI) / 180));
    const p = projectPoint(endLat, endLon, bounds);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function polygonStrokeAndFill(kind: (typeof TACTICAL_POLYGONS)[number]["kind"]) {
  switch (kind) {
    case "ccm_go":
      return {
        fill: "var(--terrain-go)",
        fillOpacity: 0.16,
        stroke: "var(--terrain-go)",
        dash: undefined,
      };
    case "ccm_slow":
      return {
        fill: "var(--terrain-slow)",
        fillOpacity: 0.16,
        stroke: "var(--terrain-slow)",
        dash: "5 3",
      };
    case "ccm_nogo":
      return {
        fill: "var(--terrain-nogo)",
        fillOpacity: 0.18,
        stroke: "var(--terrain-nogo)",
        dash: "3 3",
      };
    case "steep_slope":
      return { fill: "var(--warning)", fillOpacity: 0.15, stroke: "var(--warning)", dash: "2 3" };
    case "aor":
      return { fill: "none", fillOpacity: 0, stroke: "var(--primary)", dash: "8 4" };
    case "swamp":
      return { fill: "var(--info)", fillOpacity: 0.16, stroke: "var(--info)", dash: "3 3" };
    case "settlement":
      return {
        fill: "var(--muted-foreground)",
        fillOpacity: 0.2,
        stroke: "var(--muted-foreground)",
        dash: undefined,
      };
    case "clan_zone":
      return {
        fill: "var(--entity-narrative)",
        fillOpacity: 0.12,
        stroke: "var(--entity-narrative)",
        dash: "6 4",
      };
    case "sympathizer_zone":
      return { fill: "var(--warning)", fillOpacity: 0.16, stroke: "var(--warning)", dash: "4 3" };
    case "safe_zone":
      return {
        fill: "var(--success)",
        fillOpacity: 0.18,
        stroke: "var(--success)",
        dash: undefined,
      };
    case "rain_cell":
      return { fill: "var(--info)", fillOpacity: 0.22, stroke: "var(--info)", dash: "4 4" };
    case "landing_beach":
      return {
        fill: "var(--terrain-go)",
        fillOpacity: 0.3,
        stroke: "var(--highlight)",
        dash: undefined,
      };
  }
}

function lineStyleProps(style: (typeof TACTICAL_LINES)[number]["style"]) {
  switch (style) {
    case "intl_border":
      return { stroke: "var(--destructive)", width: 2.8, dash: "9 4 2 4" };
    case "maritime_border":
      return { stroke: "var(--info)", width: 2, dash: "6 4" };
    case "admin_border":
      return { stroke: "var(--muted-foreground)", width: 1.4, dash: "4 4" };
    case "road_arterial":
      return { stroke: "var(--foreground)", width: 2.6, dash: undefined };
    case "trail":
      return { stroke: "var(--terrain-slow)", width: 1.8, dash: "4 3" };
    case "rail":
      return { stroke: "var(--muted-foreground)", width: 2, dash: "2 3" };
    case "river":
      return { stroke: "var(--info)", width: 3, dash: undefined };
    case "pipeline":
      return { stroke: "var(--warning)", width: 2.2, dash: "7 3" };
    case "powerline":
      return { stroke: "var(--chart-3)", width: 1.8, dash: "3 3" };
    case "ais_track":
      return { stroke: "var(--info)", width: 2.2, dash: "5 3" };
    case "adsb_track":
      return { stroke: "var(--chart-2)", width: 1.8, dash: "2 4" };
    case "infiltration_route":
      return { stroke: "var(--force-red)", width: 2.4, dash: "6 3" };
    case "smuggling_route":
      return { stroke: "var(--entity-event)", width: 2.2, dash: "4 3" };
    case "ocean_current":
      return { stroke: "var(--info)", width: 2.4, dash: "8 3" };
    case "uav_route":
      return { stroke: "var(--highlight)", width: 2, dash: "5 4" };
  }
}

export function MapCanvas({
  bounds = DEFAULT_VIEW_BOUNDS,
  activeSubLayers,
  sensorMode,
  showSatellite,
  afterTileUrl,
  beforeTileUrl,
  satelliteOpacity,
  bandPreset,
  compareMode,
  swipePercent,
  onSwipeChange,
  viewshed,
  showHeatmap,
  heatmapCells,
  showClusters,
  clusters,
  selectedClusterId,
  onSelectCluster,
  showEvents,
  events,
  highlightedEventId,
  onSelectEvent,
  locations,
  onSelectLocation,
  selectedFeatureId,
  onSelectTacticalPoint,
  changePolygons,
  drawingAoi,
  aoi,
  onAoiChange,
}: MapCanvasProps) {
  const { t } = useTranslation();
  const clipId = useId();
  const vegPatternId = useId();
  const builtPatternId = useId();
  const waterPatternId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [cursorReadout, setCursorReadout] = useState<{
    lat: number;
    lon: number;
    elevM: number;
  }>({ lat: 4.142, lon: 117.838, elevM: computeSpotElevationMeters(4.142, 117.838) });

  const maxHeatCount = Math.max(1, ...heatmapCells.map((c) => Number(c.count)));
  const swipeX = (swipePercent / 100) * VIEWBOX_WIDTH;

  const toViewBoxCoords = (clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const width = rect.width || VIEWBOX_WIDTH;
    const height = rect.height || VIEWBOX_HEIGHT;
    return {
      x: Math.max(0, Math.min(VIEWBOX_WIDTH, ((clientX - rect.left) / width) * VIEWBOX_WIDTH)),
      y: Math.max(0, Math.min(VIEWBOX_HEIGHT, ((clientY - rect.top) / height) * VIEWBOX_HEIGHT)),
    };
  };

  const effectiveRasterHref = () => {
    if (sensorMode === "sar") return "/assets/satellite/sar-all-weather.svg";
    if (sensorMode === "uav") return "/assets/satellite/uav-orthophoto.svg";
    if (sensorMode === "thermal") return "/assets/satellite/thermal-swir-tir.svg";
    return afterTileUrl.split("?")[0] ?? afterTileUrl;
  };
  const beforeHref = beforeTileUrl.split("?")[0] ?? beforeTileUrl;

  const visiblePolygons = TACTICAL_POLYGONS.filter((p) => activeSubLayers.has(p.subLayer));
  const visibleLines = TACTICAL_LINES.filter((l) => activeSubLayers.has(l.subLayer));
  const visiblePoints = TACTICAL_POINTS.filter((p) => activeSubLayers.has(p.subLayer));

  const viewshedPolygonPoints = viewshed.rays
    .map((r) => {
      const p = projectPoint(r.endLat, r.endLon, bounds);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
  const observerPt = projectPoint(viewshed.observer.lat, viewshed.observer.lon, bounds);

  return (
    <div className="relative size-full overflow-hidden rounded-lg border border-border bg-surface-inset select-none">
      <svg
        ref={svgRef}
        data-testid="geosint-map-canvas"
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        aria-label={t("map.canvasAria")}
        onPointerDown={(e) => {
          if (!drawingAoi) return;
          const pt = toViewBoxCoords(e.clientX, e.clientY);
          setDragStart(pt);
          setDragCurrent(pt);
        }}
        onPointerMove={(e) => {
          const pt = toViewBoxCoords(e.clientX, e.clientY);
          const geo = unprojectPoint(pt.x, pt.y, bounds);
          setCursorReadout({
            lat: geo.lat,
            lon: geo.lon,
            elevM: computeSpotElevationMeters(geo.lat, geo.lon),
          });
          if (drawingAoi && dragStart) {
            setDragCurrent(pt);
          }
        }}
        onPointerUp={() => {
          if (!drawingAoi || !dragStart || !dragCurrent) return;
          const p1 = unprojectPoint(dragStart.x, dragStart.y, bounds);
          const p2 = unprojectPoint(dragCurrent.x, dragCurrent.y, bounds);
          onAoiChange({
            minLon: Math.min(p1.lon, p2.lon),
            maxLon: Math.max(p1.lon, p2.lon),
            minLat: Math.min(p1.lat, p2.lat),
            maxLat: Math.max(p1.lat, p2.lat),
          });
          setDragStart(null);
          setDragCurrent(null);
        }}
        className="size-full"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width={swipeX} height={VIEWBOX_HEIGHT} />
          </clipPath>
          <pattern
            id={vegPatternId}
            width="8"
            height="8"
            patternTransform="rotate(45)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="var(--change-vegetation-loss)"
              strokeWidth="2.5"
            />
          </pattern>
          <pattern
            id={builtPatternId}
            width="8"
            height="8"
            patternTransform="rotate(-45)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="var(--change-built-up-gain)"
              strokeWidth="2.5"
            />
          </pattern>
          <pattern id={waterPatternId} width="8" height="8" patternUnits="userSpaceOnUse">
            <line x1="0" y1="4" x2="8" y2="4" stroke="var(--change-water)" strokeWidth="2" />
          </pattern>
        </defs>

        {/* 1. Self-hosted coastal-hilly-border theater basemap */}
        <rect
          x="0"
          y="0"
          width={VIEWBOX_WIDTH}
          height={VIEWBOX_HEIGHT}
          fill="var(--surface-inset)"
        />
        <polygon
          points={polygonToSvgPoints(COASTLINE_LAND_RING, bounds)}
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth="1.5"
        />

        {/* Layer 2a: DEM Hypsometric Elevation Bands */}
        {activeSubLayers.has("2a") ? (
          <g data-testid="dem-elevation-layer">
            <polygon
              points={polygonToSvgPoints(DEM_HIGHLAND_RING, bounds)}
              fill="var(--primary)"
              fillOpacity="0.12"
            />
            <polygon
              points={polygonToSvgPoints(DEM_PEAK_RING, bounds)}
              fill="var(--highlight)"
              fillOpacity="0.16"
            />
          </g>
        ) : null}

        {/* Layer 1: Multi-Sensor Imagery (Optical VHR / SAR / UAV / SWIR-TIR) + Swipe Compare */}
        {showSatellite ? (
          <g
            data-testid="satellite-layer"
            data-preset={bandPreset}
            data-sensor={sensorMode}
            opacity={satelliteOpacity}
          >
            <image
              href={effectiveRasterHref()}
              x="0"
              y="0"
              width={VIEWBOX_WIDTH}
              height={VIEWBOX_HEIGHT}
              preserveAspectRatio="none"
            />
            {compareMode ? (
              <image
                href={beforeHref}
                x="0"
                y="0"
                width={VIEWBOX_WIDTH}
                height={VIEWBOX_HEIGHT}
                preserveAspectRatio="none"
                clipPath={`url(#${clipId})`}
              />
            ) : null}
          </g>
        ) : null}

        {/* Coordinate Graticule */}
        {[117.72, 117.78, 117.84, 117.9].map((lon) => {
          const { x } = projectPoint(bounds.maxLat, lon, bounds);
          return (
            <g key={lon}>
              <line
                x1={x}
                y1={0}
                x2={x}
                y2={VIEWBOX_HEIGHT}
                stroke="var(--border)"
                strokeDasharray="3 5"
                strokeOpacity="0.45"
              />
              <text
                x={x + 4}
                y={15}
                fill="var(--subtle-foreground)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {lon.toFixed(2)}°E
              </text>
            </g>
          );
        })}
        {[4.07, 4.11, 4.15, 4.19].map((lat) => {
          const { y } = projectPoint(lat, bounds.minLon, bounds);
          return (
            <g key={lat}>
              <line
                x1={0}
                y1={y}
                x2={VIEWBOX_WIDTH}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="3 5"
                strokeOpacity="0.45"
              />
              <text
                x={8}
                y={y - 4}
                fill="var(--subtle-foreground)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {lat.toFixed(2)}°N
              </text>
            </g>
          );
        })}

        {/* Multi-Layer Tactical Polygons (CCM, Slope, AOR, Swamp, Settlements, Clan, Safe Zone, Rain, Landing Beach) */}
        {visiblePolygons.map((poly) => {
          const st = polygonStrokeAndFill(poly.kind);
          return (
            <polygon
              key={poly.id}
              data-testid={`tactical-poly-${poly.id}`}
              points={polygonToSvgPoints(poly.ring, bounds)}
              fill={st.fill}
              fillOpacity={st.fillOpacity}
              stroke={st.stroke}
              strokeWidth="1.6"
              strokeDasharray={st.dash}
            />
          );
        })}

        {/* Layer 2b: Topographic Contours & Live Radial Viewshed (Line-of-Sight) */}
        {activeSubLayers.has("2b") ? (
          <g data-testid="viewshed-cone">
            {CONTOUR_LINES.map((c) => {
              const first = c.points[0];
              const labelPos = first ? projectPoint(first[1], first[0], bounds) : { x: 20, y: 20 };
              return (
                <g key={c.elevationM}>
                  <polyline
                    points={polygonToSvgPoints(c.points, bounds)}
                    fill="none"
                    stroke="var(--subtle-foreground)"
                    strokeWidth="1.1"
                    strokeDasharray="4 2"
                    strokeOpacity="0.7"
                  />
                  <text
                    x={labelPos.x + 6}
                    y={labelPos.y - 3}
                    fill="var(--subtle-foreground)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                  >
                    {c.elevationM}m
                  </text>
                </g>
              );
            })}

            {/* Unobstructed visible LOS polygon */}
            <polygon
              points={viewshedPolygonPoints}
              fill="var(--terrain-go)"
              fillOpacity="0.18"
              stroke="var(--terrain-go)"
              strokeWidth="1.5"
            />
            {/* Obstructed dead-ground shadow rays beyond ridges */}
            {viewshed.rays
              .filter((r) => r.obstructed)
              .map((r) => {
                const start = projectPoint(r.endLat, r.endLon, bounds);
                const end = projectPoint(r.tipLat, r.tipLon, bounds);
                return (
                  <line
                    key={r.azimuthDeg}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke="var(--terrain-nogo)"
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                    strokeOpacity="0.75"
                  />
                );
              })}
            <circle
              cx={observerPt.x}
              cy={observerPt.y}
              r={5.5}
              fill="var(--highlight)"
              stroke="var(--background)"
              strokeWidth="2"
            />
          </g>
        ) : null}

        {/* AI Satellite Change Detection Polygons */}
        {changePolygons.map((poly) => {
          const ring = parsePolygonRings(poly.geometryGeojson);
          if (ring.length === 0) return null;
          const stroke =
            poly.type === ChangeType.VEGETATION_LOSS
              ? "var(--change-vegetation-loss)"
              : poly.type === ChangeType.BUILT_UP_GAIN
                ? "var(--change-built-up-gain)"
                : "var(--change-water)";
          const fillPattern =
            poly.type === ChangeType.VEGETATION_LOSS
              ? `url(#${vegPatternId})`
              : poly.type === ChangeType.BUILT_UP_GAIN
                ? `url(#${builtPatternId})`
                : `url(#${waterPatternId})`;
          return (
            <polygon
              key={`${poly.type}-${poly.areaM2}`}
              data-testid="change-polygon"
              points={polygonToSvgPoints(ring, bounds)}
              fill={fillPattern}
              stroke={stroke}
              strokeWidth="2"
            />
          );
        })}

        {/* Multi-Layer Vector Lines (Borders, Roads, Trails, Rail, Rivers, Pipelines, Power, AIS/ADS-B, Infiltration, Smuggling, Current) */}
        {visibleLines.map((ln) => {
          const st = lineStyleProps(ln.style);
          return (
            <polyline
              key={ln.id}
              data-testid={`tactical-line-${ln.id}`}
              points={polygonToSvgPoints(ln.points, bounds)}
              fill="none"
              stroke={st.stroke}
              strokeWidth={st.width}
              strokeDasharray={st.dash}
              strokeOpacity="0.88"
            />
          );
        })}

        {/* H3 Tactical Threat / Activity Density Heatmap */}
        {showHeatmap
          ? heatmapCells.map((cell) => {
              const boundary = cellToBoundary(cell.cellId);
              const pts = boundary
                .map(([lat, lon]) => {
                  const { x, y } = projectPoint(lat, lon, bounds);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(" ");
              const alpha = Math.max(0.26, Math.min(0.72, cell.meanConfidence * 0.75));
              return (
                <polygon
                  key={cell.cellId}
                  data-testid="h3-cell"
                  points={pts}
                  fill={heatFillVar(Number(cell.count), maxHeatCount)}
                  fillOpacity={alpha}
                  stroke="var(--foreground)"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
              );
            })
          : null}

        {/* Spatial-Temporal Tactical Concentration Clusters */}
        {showClusters
          ? clusters.map((cluster) => {
              if (!cluster.centroid) return null;
              const { x, y } = projectPoint(cluster.centroid.lat, cluster.centroid.lon, bounds);
              const pxRadius = Math.max(22, cluster.radiusKm * 18);
              const isSelected = cluster.clusterId === selectedClusterId;
              return (
                // biome-ignore lint/a11y/useSemanticElements: SVG <g> group cannot be replaced by HTML <button>
                <g
                  key={cluster.clusterId}
                  role="button"
                  tabIndex={0}
                  aria-label={`${t("map.clusterLabel")}: ${cluster.clusterId}`}
                  onClick={() => onSelectCluster(cluster)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectCluster(cluster);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={pxRadius}
                    fill="var(--primary)"
                    fillOpacity="0.13"
                    stroke={isSelected ? "var(--highlight)" : "var(--primary)"}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    strokeDasharray={isSelected ? undefined : "5 3"}
                  />
                  <text
                    x={x}
                    y={y - pxRadius - 5}
                    textAnchor="middle"
                    fill="var(--foreground)"
                    stroke="var(--background)"
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontSize="10"
                    fontFamily="var(--font-condensed)"
                    fontWeight="600"
                  >
                    {cluster.memberEntityIds.length} {t("map.membersShort")}
                  </text>
                </g>
              );
            })
          : null}

        {/* Layer 5a: Directional BTS Azimuth Sector Cones */}
        {visiblePoints
          .filter((pt) => pt.symbol === "bts" && pt.sectorRangeKm && pt.headingDeg !== undefined)
          .map((bts) => (
            <polygon
              key={`cone-${bts.id}`}
              data-testid="bts-azimuth-cone"
              points={buildSectorConePoints(
                bts.lat,
                bts.lon,
                bts.headingDeg ?? 0,
                bts.sectorSpreadDeg ?? 100,
                bts.sectorRangeKm ?? 4,
                bounds,
              )}
              fill="var(--chart-3)"
              fillOpacity="0.18"
              stroke="var(--chart-3)"
              strokeWidth="1.25"
              strokeDasharray="3 2"
            />
          ))}

        {/* Tactical Point Symbols across Layers 1d, 3b, 3c, 4a-4c, 5a-5c, 6c, 7a-7b */}
        {visiblePoints.map((pt) => {
          const { x, y } = projectPoint(pt.lat, pt.lon, bounds);
          const isSelected = pt.id === selectedFeatureId;
          const isBlue = pt.symbol === "bft";
          const isRed = pt.symbol === "red";
          const isThermal = pt.symbol === "thermal";
          const isObvit = pt.symbol === "obvitnas" || pt.symbol === "medevac";

          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG <g> group cannot be replaced by HTML <button>
            <g
              key={pt.id}
              data-testid={`tactical-pt-${pt.id}`}
              role="button"
              tabIndex={0}
              aria-label={pt.code}
              onClick={() => onSelectTacticalPoint(pt)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectTacticalPoint(pt);
                }
              }}
              className="cursor-pointer"
            >
              {isSelected ? (
                <circle
                  cx={x}
                  cy={y}
                  r={14}
                  fill="none"
                  stroke="var(--highlight)"
                  strokeWidth="2.5"
                />
              ) : null}

              {/* Distinct NATO APP-6 / Tactical Symbology (shape + colour + text code) */}
              {isBlue ? (
                <rect
                  x={x - 8}
                  y={y - 6}
                  width="16"
                  height="12"
                  rx="1.5"
                  fill="var(--force-blue)"
                  stroke="var(--background)"
                  strokeWidth="1.8"
                />
              ) : isRed ? (
                <polygon
                  points={`${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`}
                  fill="var(--force-red)"
                  stroke="var(--background)"
                  strokeWidth="1.8"
                />
              ) : isThermal ? (
                <circle
                  cx={x}
                  cy={y}
                  r={7}
                  fill="var(--warning)"
                  stroke="var(--destructive)"
                  strokeWidth="2"
                />
              ) : isObvit ? (
                <rect
                  x={x - 6.5}
                  y={y - 6.5}
                  width="13"
                  height="13"
                  rx="2"
                  fill="var(--chart-4)"
                  stroke="var(--background)"
                  strokeWidth="1.8"
                />
              ) : (
                <circle
                  cx={x}
                  cy={y}
                  r={5.8}
                  fill="var(--primary)"
                  stroke="var(--background)"
                  strokeWidth="1.6"
                />
              )}

              <text
                x={x + 10}
                y={y + 3.5}
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth="2.8"
                paintOrder="stroke"
                fontSize="9.5"
                fontFamily="var(--font-mono)"
                fontWeight="600"
              >
                {pt.code}
              </text>
            </g>
          );
        })}

        {/* Entity Locations (High + Optional Low-Confidence) */}
        {locations.map((loc) => {
          if (!loc.location) return null;
          const { x, y } = projectPoint(loc.location.lat, loc.location.lon, bounds);
          const lowConf = (loc.confidence?.score ?? 1) < 0.5;
          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG <g> group cannot be replaced by HTML <button>
            <g
              key={loc.id}
              data-testid={lowConf ? "low-confidence-location" : "high-confidence-location"}
              role="button"
              tabIndex={0}
              aria-label={loc.displayName}
              onClick={() => onSelectLocation(loc.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectLocation(loc.id);
                }
              }}
              className="cursor-pointer"
            >
              <polygon
                points={`${x},${y - 7} ${x + 6},${y + 5} ${x - 6},${y + 5}`}
                fill={lowConf ? "var(--surface-inset)" : "var(--entity-location)"}
                stroke={lowConf ? "var(--confidence-low)" : "var(--background)"}
                strokeDasharray={lowConf ? "2 2" : undefined}
                strokeWidth="1.6"
              />
            </g>
          );
        })}

        {/* Ground Conflict & Tactical Incident Markers */}
        {showEvents
          ? events.map((ev) => {
              if (!ev.location) return null;
              const { x, y } = projectPoint(ev.location.lat, ev.location.lon, bounds);
              const isHighlighted = ev.eventId === highlightedEventId;
              return (
                // biome-ignore lint/a11y/useSemanticElements: SVG <g> group cannot be replaced by HTML <button>
                <g
                  key={ev.eventId}
                  data-testid={`map-event-${ev.eventId}`}
                  role="button"
                  tabIndex={0}
                  aria-label={ev.title}
                  onClick={() => onSelectEvent(ev.eventId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectEvent(ev.eventId);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {isHighlighted ? (
                    <circle
                      cx={x}
                      cy={y}
                      r={15}
                      fill="none"
                      stroke="var(--highlight)"
                      strokeWidth="2.5"
                    />
                  ) : null}
                  <circle
                    cx={x}
                    cy={y}
                    r={7}
                    fill="var(--entity-event)"
                    stroke={isHighlighted ? "var(--highlight)" : "var(--background)"}
                    strokeWidth="2"
                  />
                </g>
              );
            })
          : null}

        {/* Active or In-Progress AOI Rectangle */}
        {aoi
          ? (() => {
              const nw = projectPoint(aoi.maxLat, aoi.minLon, bounds);
              const se = projectPoint(aoi.minLat, aoi.maxLon, bounds);
              return (
                <rect
                  data-testid="aoi-Filter-box"
                  x={nw.x}
                  y={nw.y}
                  width={Math.max(4, se.x - nw.x)}
                  height={Math.max(4, se.y - nw.y)}
                  fill="var(--highlight)"
                  fillOpacity="0.1"
                  stroke="var(--highlight)"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
              );
            })()
          : null}
        {dragStart && dragCurrent ? (
          <rect
            x={Math.min(dragStart.x, dragCurrent.x)}
            y={Math.min(dragStart.y, dragCurrent.y)}
            width={Math.abs(dragCurrent.x - dragStart.x)}
            height={Math.abs(dragCurrent.y - dragStart.y)}
            fill="var(--highlight)"
            fillOpacity="0.15"
            stroke="var(--highlight)"
            strokeWidth="2"
          />
        ) : null}

        {/* Before/After Swipe Compare Divider */}
        {showSatellite && compareMode ? (
          <g data-testid="swipe-divider">
            <line
              x1={swipeX}
              y1={0}
              x2={swipeX}
              y2={VIEWBOX_HEIGHT}
              stroke="var(--highlight)"
              strokeWidth="2.5"
            />
            <rect
              x={swipeX - 58}
              y={14}
              width="52"
              height="20"
              rx="3"
              fill="var(--popover)"
              stroke="var(--border)"
            />
            <text
              x={swipeX - 32}
              y={28}
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="10"
              fontWeight="600"
            >
              {t("map.beforeShort")}
            </text>
            <rect
              x={swipeX + 6}
              y={14}
              width="52"
              height="20"
              rx="3"
              fill="var(--popover)"
              stroke="var(--border)"
            />
            <text
              x={swipeX + 32}
              y={28}
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="10"
              fontWeight="600"
            >
              {t("map.afterShort")}
            </text>
          </g>
        ) : null}
      </svg>

      {/* Top-Left Tactical Telemetry HUD (Cursor WGS84 + DEM Spot Elevation) */}
      <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-2 rounded-sm border border-border bg-popover/90 px-2 py-1 font-mono text-xs text-foreground tabular-nums shadow-elevation-1">
        <span>
          {cursorReadout.lat.toFixed(4)}°N, {cursorReadout.lon.toFixed(4)}°E
        </span>
        <span className="text-muted-foreground">·</span>
        <span>DEM {cursorReadout.elevM}m</span>
      </div>

      {/* Accessible Before/After Swipe Range Slider */}
      {showSatellite && compareMode ? (
        <div className="pointer-events-auto absolute inset-x-6 bottom-8 flex items-center gap-3 rounded-md border border-border bg-popover/95 px-3 py-1.5 shadow-elevation-3">
          <span className="text-xs font-medium text-muted-foreground">{t("map.swipeLabel")}</span>
          <input
            type="range"
            min={5}
            max={95}
            value={swipePercent}
            aria-label={t("map.swipeLabel")}
            onChange={(e) => onSwipeChange(Number(e.target.value))}
            className="flex-1 accent-highlight"
          />
          <span className="text-xs font-medium tabular-nums">{swipePercent}%</span>
        </div>
      ) : null}

      {/* Mandatory OpenStreetMap + Self-Hosted Attribution */}
      <div className="pointer-events-none absolute right-2 bottom-1.5 rounded-xs bg-card/90 px-2 py-0.5 text-xs text-subtle-foreground">
        © OpenStreetMap contributors (ODbL) · PMTiles Offline · Multi-Sensor COP (DUMMY)
      </div>
    </div>
  );
}
