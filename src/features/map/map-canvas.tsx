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
  CIPUNAGARA_ESTUARY,
  COASTLINE_LAND_RING,
  type CorridorBounds,
  DEFAULT_VIEW_BOUNDS,
  PANTURA_HIGHWAY,
  PORT_ACCESS_CORRIDOR,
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
  showSatellite: boolean;
  afterTileUrl: string;
  beforeTileUrl: string;
  satelliteOpacity: number;
  bandPreset: BandPreset;
  compareMode: boolean;
  swipePercent: number;
  onSwipeChange: (pct: number) => void;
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

export function MapCanvas({
  bounds = DEFAULT_VIEW_BOUNDS,
  showSatellite,
  afterTileUrl,
  beforeTileUrl,
  satelliteOpacity,
  bandPreset,
  compareMode,
  swipePercent,
  onSwipeChange,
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

  const presetHref = (basePath: string) => basePath.split("?")[0] ?? basePath;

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
          if (!drawingAoi || !dragStart) return;
          setDragCurrent(toViewBoxCoords(e.clientX, e.clientY));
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
          {/* Colour-blind safe hatch patterns for satellite change polygons (data-viz.md). */}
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

        {/* 1. Self-hosted offline Indonesia coastal corridor basemap */}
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
        {/* Coordinate graticule */}
        {[107.82, 107.86, 107.9, 107.94].map((lon) => {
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
                y={16}
                fill="var(--subtle-foreground)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {lon.toFixed(2)}°E
              </text>
            </g>
          );
        })}
        {[-6.22, -6.25, -6.28, -6.31].map((lat) => {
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
                {lat.toFixed(2)}°S
              </text>
            </g>
          );
        })}

        {/* 2. Satellite imagery layer + Before/After Swipe Compare */}
        {showSatellite ? (
          <g data-testid="satellite-layer" data-preset={bandPreset} opacity={satelliteOpacity}>
            <image
              href={presetHref(afterTileUrl)}
              x="0"
              y="0"
              width={VIEWBOX_WIDTH}
              height={VIEWBOX_HEIGHT}
              preserveAspectRatio="none"
            />
            {compareMode ? (
              <image
                href={presetHref(beforeTileUrl)}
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

        {/* Vector roads & river estuary on top of basemap/imagery */}
        <polyline
          points={polygonToSvgPoints(CIPUNAGARA_ESTUARY, bounds)}
          fill="none"
          stroke="var(--info)"
          strokeWidth="2.5"
          strokeOpacity="0.7"
        />
        <polyline
          points={polygonToSvgPoints(PANTURA_HIGHWAY, bounds)}
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="3"
          strokeOpacity="0.75"
        />
        <polyline
          points={polygonToSvgPoints(PORT_ACCESS_CORRIDOR, bounds)}
          fill="none"
          stroke="var(--muted-foreground)"
          strokeDasharray="6 3"
          strokeWidth="2.5"
        />

        {/* 3. AI Satellite Change Detection Polygons */}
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

        {/* 4. H3 Narrative Concentration Heatmap */}
        {showHeatmap
          ? heatmapCells.map((cell) => {
              const boundary = cellToBoundary(cell.cellId);
              const pts = boundary
                .map(([lat, lon]) => {
                  const { x, y } = projectPoint(lat, lon, bounds);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(" ");
              const alpha = Math.max(0.28, Math.min(0.78, cell.meanConfidence * 0.8));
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
                >
                  <title>{`H3 ${cell.cellId}: ${String(cell.count)} (${Math.round(cell.meanConfidence * 100)}%)`}</title>
                </polygon>
              );
            })
          : null}

        {/* 5. Spatial-Temporal Activity Clusters */}
        {showClusters
          ? clusters.map((cluster) => {
              if (!cluster.centroid) return null;
              const { x, y } = projectPoint(cluster.centroid.lat, cluster.centroid.lon, bounds);
              const pxRadius = Math.max(22, cluster.radiusKm * 22);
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
                    fillOpacity="0.14"
                    stroke={isSelected ? "var(--highlight)" : "var(--primary)"}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    strokeDasharray={isSelected ? undefined : "5 3"}
                  />
                  <text
                    x={x}
                    y={y - pxRadius - 6}
                    textAnchor="middle"
                    fill="var(--foreground)"
                    stroke="var(--background)"
                    strokeWidth="3"
                    paintOrder="stroke"
                    fontSize="11"
                    fontFamily="var(--font-condensed)"
                    fontWeight="600"
                  >
                    {cluster.memberEntityIds.length} {t("map.membersShort")}
                  </text>
                </g>
              );
            })
          : null}

        {/* 6. Corridor Entity Locations (high + optional low-confidence) */}
        {locations.map((loc) => {
          if (!loc.location) return null;
          const { x, y } = projectPoint(loc.location.lat, loc.location.lon, bounds);
          const lowConf = (loc.confidence?.score ?? 1) < 0.5;
          const alignEnd = x > VIEWBOX_WIDTH * 0.58;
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
                points={`${x},${y - 8} ${x + 7},${y + 6} ${x - 7},${y + 6}`}
                fill={lowConf ? "var(--surface-inset)" : "var(--entity-location)"}
                stroke={lowConf ? "var(--confidence-low)" : "var(--background)"}
                strokeDasharray={lowConf ? "2 2" : undefined}
                strokeWidth="1.75"
              />
              <text
                x={alignEnd ? x - 10 : x + 10}
                y={y + 4}
                textAnchor={alignEnd ? "end" : "start"}
                fill={lowConf ? "var(--muted-foreground)" : "var(--foreground)"}
                stroke="var(--background)"
                strokeWidth="3"
                paintOrder="stroke"
                fontSize="11"
                fontFamily="var(--font-condensed)"
                fontWeight="600"
              >
                {loc.displayName}
              </text>
            </g>
          );
        })}

        {/* 7. Ground Events Layer */}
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
                      r={16}
                      fill="none"
                      stroke="var(--highlight)"
                      strokeWidth="2.5"
                    />
                  ) : null}
                  <circle
                    cx={x}
                    cy={y}
                    r={7.5}
                    fill="var(--entity-event)"
                    stroke={isHighlighted ? "var(--highlight)" : "var(--background)"}
                    strokeWidth="2"
                  />
                </g>
              );
            })
          : null}

        {/* 8. Active or In-Progress AOI Rectangle */}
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

        {/* Before/After Swipe Compare Divider (amber attention handle) */}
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
              x={swipeX - 56}
              y={14}
              width="50"
              height="20"
              rx="3"
              fill="var(--popover)"
              stroke="var(--border)"
            />
            <text
              x={swipeX - 31}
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
              width="50"
              height="20"
              rx="3"
              fill="var(--popover)"
              stroke="var(--border)"
            />
            <text
              x={swipeX + 31}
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

      {/* Accessible keyboard/pointer range slider for Before/After Swipe Compare */}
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

      {/* Mandatory OpenStreetMap + local PMTiles attribution (ADR-0002, Spec 004 FR-001) */}
      <div className="pointer-events-none absolute right-2 bottom-1.5 rounded-xs bg-card/90 px-2 py-0.5 text-xs text-subtle-foreground">
        © OpenStreetMap contributors (ODbL) · PMTiles Indonesia Offline · Sentinel-2 / Landsat
        (DUMMY)
      </div>
    </div>
  );
}
