import { cellToBoundary } from "h3-js";
import * as maplibregl from "maplibre-gl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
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
import { OSM_TILE_ATTRIBUTION, OSM_TILE_TEMPLATE } from "../../../config/map-providers";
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

function buildSectorConeCoords(
  lat: number,
  lon: number,
  azimuthDeg: number,
  spreadDeg: number,
  rangeKm: number,
): [number, number][] {
  const coords: [number, number][] = [[lon, lat]];
  const half = spreadDeg / 2;
  for (let a = azimuthDeg - half; a <= azimuthDeg + half; a += 15) {
    const rad = (a * Math.PI) / 180;
    const endLat = lat + (Math.cos(rad) * rangeKm) / 110.57;
    const endLon = lon + (Math.sin(rad) * rangeKm) / (111.32 * Math.cos((lat * Math.PI) / 180));
    coords.push([endLon, endLat]);
  }
  coords.push([lon, lat]);
  return coords;
}

function buildSectorConePoints(
  lat: number,
  lon: number,
  azimuthDeg: number,
  spreadDeg: number,
  rangeKm: number,
  bounds: CorridorBounds,
): string {
  return buildSectorConeCoords(lat, lon, azimuthDeg, spreadDeg, rangeKm)
    .slice(0, -1)
    .map(([cLon, cLat]) => {
      const p = projectPoint(cLat, cLon, bounds);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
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

function supportsWebGl(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function cssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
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
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [rasterLoadError, setRasterLoadError] = useState(false);

  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [cursorReadout, setCursorReadout] = useState<{
    lat: number;
    lon: number;
    elevM: number;
  }>({ lat: 4.142, lon: 117.838, elevM: computeSpotElevationMeters(4.142, 117.838) });

  const webglAvailable = useMemo(() => supportsWebGl(), []);
  const maxHeatCount = Math.max(1, ...heatmapCells.map((c) => Number(c.count)));
  const swipeX = (swipePercent / 100) * VIEWBOX_WIDTH;

  const effectiveRasterHref = () => {
    if (sensorMode === "sar") return "/assets/satellite/sar-all-weather.png";
    if (sensorMode === "uav") return "/assets/satellite/uav-orthophoto.png";
    if (sensorMode === "thermal") return "/assets/satellite/thermal-swir-tir.png";
    return afterTileUrl.split("?")[0] ?? afterTileUrl;
  };
  const rasterHref = effectiveRasterHref();
  const rasterCoordinates = useMemo<maplibregl.Coordinates>(
    () => [
      [bounds.minLon, bounds.maxLat],
      [bounds.maxLon, bounds.maxLat],
      [bounds.maxLon, bounds.minLat],
      [bounds.minLon, bounds.minLat],
    ],
    [bounds.minLon, bounds.maxLon, bounds.minLat, bounds.maxLat],
  );
  const beforeHref = beforeTileUrl.split("?")[0] ?? beforeTileUrl;

  const visiblePolygons = useMemo(
    () => TACTICAL_POLYGONS.filter((p) => activeSubLayers.has(p.subLayer)),
    [activeSubLayers],
  );
  const visibleLines = useMemo(
    () => TACTICAL_LINES.filter((l) => activeSubLayers.has(l.subLayer)),
    [activeSubLayers],
  );
  const visiblePoints = useMemo(
    () => TACTICAL_POINTS.filter((p) => activeSubLayers.has(p.subLayer)),
    [activeSubLayers],
  );

  // Initialize real interactive MapLibre GL JS instance when WebGL is available.
  useEffect(() => {
    if (!webglAvailable || !mapContainerRef.current) return;
    maplibregl.setWorkerUrl("/assets/maplibre-gl-worker.mjs");

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          "osm-raster": {
            type: "raster",
            tiles: [OSM_TILE_TEMPLATE],
            tileSize: 256,
            attribution: OSM_TILE_ATTRIBUTION,
          },
          "tactical-polys": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "tactical-lines": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "h3-heatmap": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "bts-cones": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "viewshed-los": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
          "tactical-points": {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          },
        },
        layers: [
          {
            id: "bg-sea",
            type: "background",
            paint: {
              "background-color": document.documentElement.classList.contains("dark")
                ? "#091926"
                : "#d7e6f0",
            },
          },
          {
            id: "osm-raster",
            type: "raster",
            source: "osm-raster",
          },
          {
            id: "tactical-polys-fill",
            type: "fill",
            source: "tactical-polys",
            paint: {
              "fill-color": ["get", "fillColor"],
              "fill-opacity": ["get", "fillOpacity"],
            },
          },
          {
            id: "tactical-polys-line",
            type: "line",
            source: "tactical-polys",
            paint: {
              "line-color": ["get", "strokeColor"],
              "line-width": 1.6,
            },
          },
          {
            id: "viewshed-fill",
            type: "fill",
            source: "viewshed-los",
            paint: {
              "fill-color": cssVar("--terrain-go", "#34c463"),
              "fill-opacity": 0.22,
              "fill-outline-color": cssVar("--terrain-go", "#34c463"),
            },
          },
          {
            id: "bts-cones-fill",
            type: "fill",
            source: "bts-cones",
            paint: {
              "fill-color": cssVar("--chart-3", "#cd8d25"),
              "fill-opacity": 0.2,
              "fill-outline-color": cssVar("--chart-3", "#cd8d25"),
            },
          },
          {
            id: "h3-heatmap-fill",
            type: "fill",
            source: "h3-heatmap",
            paint: {
              "fill-color": ["get", "fillColor"],
              "fill-opacity": ["get", "fillOpacity"],
            },
          },
          {
            id: "tactical-lines-stroke",
            type: "line",
            source: "tactical-lines",
            paint: {
              "line-color": ["get", "strokeColor"],
              "line-width": ["get", "width"],
            },
          },
          {
            id: "tactical-points-circle",
            type: "circle",
            source: "tactical-points",
            paint: {
              "circle-radius": 6.5,
              "circle-color": ["get", "color"],
              "circle-stroke-color": cssVar("--background", "#0d0c0c"),
              "circle-stroke-width": 2,
            },
          },
        ],
      },
      center: [(bounds.minLon + bounds.maxLon) / 2, (bounds.minLat + bounds.maxLat) / 2],
      zoom: 11.4,
      minZoom: 8,
      maxZoom: 17,
    });

    mapInstanceRef.current = map;
    map.on("load", () => {
      map.addSource("satellite-imagery", {
        type: "image",
        coordinates: rasterCoordinates,
      });
      map.addLayer(
        {
          id: "satellite-imagery",
          type: "raster",
          source: "satellite-imagery",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": 0.85,
            "raster-fade-duration": 0,
          },
        },
        "tactical-polys-fill",
      );
      setMapReady(true);
    });

    map.on("mousemove", (e: maplibregl.MapMouseEvent) => {
      setCursorReadout({
        lat: e.lngLat.lat,
        lon: e.lngLat.lng,
        elevM: computeSpotElevationMeters(e.lngLat.lat, e.lngLat.lng),
      });
    });

    map.on("click", "tactical-points-circle", (e: maplibregl.MapLayerMouseEvent) => {
      const featId = e.features?.[0]?.properties?.id as string | undefined;
      if (!featId) return;
      const found = TACTICAL_POINTS.find((p) => p.id === featId);
      if (found) onSelectTacticalPoint(found);
    });

    map.on("mouseenter", "tactical-points-circle", () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "tactical-points-circle", () => {
      map.getCanvas().style.cursor = "";
    });

    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
      setMapReady(false);
    };
  }, [
    webglAvailable,
    bounds.minLon,
    bounds.maxLon,
    bounds.minLat,
    bounds.maxLat,
    onSelectTacticalPoint,
    rasterCoordinates,
  ]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    const imageSource = map.getSource("satellite-imagery") as maplibregl.ImageSource | undefined;
    if (!imageSource) {
      setRasterLoadError(true);
      return;
    }

    setRasterLoadError(false);
    const handleRasterError = () => setRasterLoadError(true);
    const handleRasterData = () => setRasterLoadError(false);
    imageSource.on("error", handleRasterError);
    imageSource.on("data", handleRasterData);
    imageSource.updateImage({ url: rasterHref, coordinates: rasterCoordinates });

    return () => {
      imageSource.off("error", handleRasterError);
      imageSource.off("data", handleRasterData);
    };
  }, [mapReady, rasterHref, rasterCoordinates]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;
    map.setLayoutProperty("satellite-imagery", "visibility", showSatellite ? "visible" : "none");
    map.setPaintProperty("satellite-imagery", "raster-opacity", satelliteOpacity);
  }, [mapReady, showSatellite, satelliteOpacity]);

  // Sync live 7-layer GeoJSON data into MapLibre GL JS sources whenever toggles/data change.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    const polySrc = map.getSource("tactical-polys") as maplibregl.GeoJSONSource | undefined;
    polySrc?.setData({
      type: "FeatureCollection",
      features: visiblePolygons.map((p) => ({
        type: "Feature",
        properties: {
          id: p.id,
          fillColor:
            p.kind === "ccm_go" || p.kind === "landing_beach"
              ? cssVar("--terrain-go", "#34c463")
              : p.kind === "ccm_nogo"
                ? cssVar("--terrain-nogo", "#e2282f")
                : p.kind === "ccm_slow" || p.kind === "steep_slope"
                  ? cssVar("--terrain-slow", "#cd8d25")
                  : cssVar("--primary", "#319963"),
          fillOpacity: p.kind === "aor" ? 0 : 0.18,
          strokeColor: cssVar("--primary", "#319963"),
        },
        geometry: {
          type: "Polygon",
          coordinates: [[...p.ring]],
        },
      })),
    });

    const lineSrc = map.getSource("tactical-lines") as maplibregl.GeoJSONSource | undefined;
    lineSrc?.setData({
      type: "FeatureCollection",
      features: visibleLines.map((ln) => ({
        type: "Feature",
        properties: {
          id: ln.id,
          strokeColor:
            ln.style === "infiltration_route"
              ? cssVar("--force-red", "#e2282f")
              : ln.style === "river" || ln.style === "ais_track" || ln.style === "ocean_current"
                ? cssVar("--info", "#439ae6")
                : cssVar("--foreground", "#fafafa"),
          width: ln.style === "road_arterial" || ln.style === "river" ? 2.8 : 2,
        },
        geometry: {
          type: "LineString",
          coordinates: [...ln.points],
        },
      })),
    });

    const losSrc = map.getSource("viewshed-los") as maplibregl.GeoJSONSource | undefined;
    losSrc?.setData({
      type: "FeatureCollection",
      features: activeSubLayers.has("2b")
        ? [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    ...viewshed.rays.map((r) => [r.endLon, r.endLat] as [number, number]),
                    [viewshed.rays[0]?.endLon ?? 117.8, viewshed.rays[0]?.endLat ?? 4.1],
                  ],
                ],
              },
            },
          ]
        : [],
    });

    const btsSrc = map.getSource("bts-cones") as maplibregl.GeoJSONSource | undefined;
    btsSrc?.setData({
      type: "FeatureCollection",
      features: visiblePoints
        .filter((pt) => pt.symbol === "bts" && pt.sectorRangeKm && pt.headingDeg !== undefined)
        .map((bts) => ({
          type: "Feature",
          properties: { id: bts.id },
          geometry: {
            type: "Polygon",
            coordinates: [
              buildSectorConeCoords(
                bts.lat,
                bts.lon,
                bts.headingDeg ?? 0,
                bts.sectorSpreadDeg ?? 100,
                bts.sectorRangeKm ?? 4,
              ),
            ],
          },
        })),
    });

    const h3Src = map.getSource("h3-heatmap") as maplibregl.GeoJSONSource | undefined;
    h3Src?.setData({
      type: "FeatureCollection",
      features: showHeatmap
        ? heatmapCells.map((cell) => {
            const ring = cellToBoundary(cell.cellId).map(
              ([lat, lon]) => [lon, lat] as [number, number],
            );
            if (ring[0]) ring.push(ring[0]);
            return {
              type: "Feature",
              properties: {
                fillColor: cssVar("--highlight", "#efae33"),
                fillOpacity: Math.max(0.25, Math.min(0.7, cell.meanConfidence * 0.7)),
              },
              geometry: { type: "Polygon", coordinates: [ring] },
            };
          })
        : [],
    });

    const ptSrc = map.getSource("tactical-points") as maplibregl.GeoJSONSource | undefined;
    ptSrc?.setData({
      type: "FeatureCollection",
      features: visiblePoints.map((pt) => ({
        type: "Feature",
        properties: {
          id: pt.id,
          code: pt.code,
          color:
            pt.symbol === "bft"
              ? cssVar("--force-blue", "#0083bd")
              : pt.symbol === "red"
                ? cssVar("--force-red", "#e2282f")
                : pt.symbol === "thermal"
                  ? cssVar("--warning", "#f5c864")
                  : cssVar("--primary", "#319963"),
        },
        geometry: { type: "Point", coordinates: [pt.lon, pt.lat] },
      })),
    });
  }, [
    mapReady,
    visiblePolygons,
    visibleLines,
    visiblePoints,
    activeSubLayers,
    viewshed,
    showHeatmap,
    heatmapCells,
  ]);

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

  const viewshedPolygonPoints = viewshed.rays
    .map((r) => {
      const p = projectPoint(r.endLat, r.endLon, bounds);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
  const observerPt = projectPoint(viewshed.observer.lat, viewshed.observer.lon, bounds);

  return (
    <div
      data-basemap-provider="openstreetmap"
      className="relative size-full min-h-96 overflow-hidden rounded-lg border border-border bg-surface-inset select-none"
    >
      {/* Live Interactive MapLibre GL JS Canvas (pan, zoom, tilt, scale) */}
      {webglAvailable ? (
        <div
          ref={mapContainerRef}
          data-testid="maplibre-gl-container"
          className="absolute inset-0 size-full"
        />
      ) : null}

      {/* Accessible Vector/Test Overlay (active in jsdom without WebGL, or transparent interaction layer) */}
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
        className={
          webglAvailable ? "pointer-events-none absolute inset-0 size-full opacity-0" : "size-full"
        }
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

        {showSatellite ? (
          <g
            data-testid="satellite-layer"
            data-preset={bandPreset}
            data-sensor={sensorMode}
            data-raster-href={rasterHref}
            opacity={satelliteOpacity}
          >
            <image
              href={rasterHref}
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

        {activeSubLayers.has("2b") ? (
          <g data-testid="viewshed-cone">
            {CONTOUR_LINES.map((c) => (
              <polyline
                key={c.elevationM}
                points={polygonToSvgPoints(c.points, bounds)}
                fill="none"
                stroke="var(--subtle-foreground)"
                strokeWidth="1.1"
                strokeDasharray="4 2"
                strokeOpacity="0.7"
              />
            ))}
            <polygon
              points={viewshedPolygonPoints}
              fill="var(--terrain-go)"
              fillOpacity="0.18"
              stroke="var(--terrain-go)"
              strokeWidth="1.5"
            />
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
                </g>
              );
            })
          : null}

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

        {visiblePoints.map((pt) => {
          const { x, y } = projectPoint(pt.lat, pt.lon, bounds);
          const isSelected = pt.id === selectedFeatureId;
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
              <circle
                cx={x}
                cy={y}
                r={5.8}
                fill="var(--primary)"
                stroke={isSelected ? "var(--highlight)" : "var(--background)"}
                strokeWidth="1.6"
              />
            </g>
          );
        })}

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
                strokeWidth="1.6"
              />
            </g>
          );
        })}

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
      </svg>

      {rasterLoadError ? (
        <div
          role="alert"
          className="absolute top-12 right-2 rounded-md border border-destructive bg-card px-3 py-2 text-sm text-destructive shadow-elevation-1"
        >
          {t("map.rasterLoadError")}
        </div>
      ) : null}

      {/* Top-Left Tactical Telemetry HUD (Cursor WGS84 + DEM Spot Elevation) */}
      <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-2 rounded-sm border border-border bg-popover/90 px-2 py-1 font-mono text-xs text-foreground tabular-nums shadow-elevation-1">
        <span>
          {cursorReadout.lat.toFixed(4)}°N, {cursorReadout.lon.toFixed(4)}°E
        </span>
        <span className="text-muted-foreground">·</span>
        <span>DEM {cursorReadout.elevM}m</span>
      </div>

      {/* Accessible Before/After Swipe Divider & Range Slider */}
      {showSatellite && compareMode ? (
        <>
          <div
            data-testid="swipe-divider"
            style={{ left: `${swipePercent}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-highlight"
          />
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
        </>
      ) : null}

      {/* Mandatory OpenStreetMap + Self-Hosted Attribution */}
      <div className="pointer-events-none absolute right-2 bottom-1.5 rounded-xs bg-card/90 px-2 py-0.5 text-xs text-subtle-foreground">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto underline"
        >
          © OpenStreetMap contributors
        </a>{" "}
        · MapLibre GL JS · Multi-Sensor COP (DUMMY)
      </div>
    </div>
  );
}
