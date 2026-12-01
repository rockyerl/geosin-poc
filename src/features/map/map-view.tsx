import { create } from "@bufbuild/protobuf";
import { anyPack, anyUnpack, timestampFromDate } from "@bufbuild/protobuf/wkt";
import { createClient } from "@connectrpc/connect";
import { useQuery, useTransport } from "@connectrpc/connect-query";
import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ErrorNotice } from "@/components/error-notice";
import { CaseService, TaskingJobKind, TaskingJobSchema } from "@/gen/geosint/cases/v1/cases_pb";
import { type Entity, EntityService, EntityType } from "@/gen/geosint/entity/v1/entity_pb";
import {
  BandPreset,
  BoundingBoxSchema,
  type ChangePolygon,
  DetectChangeRequestSchema,
  DetectChangeResponseSchema,
  GeoService,
} from "@/gen/geosint/geo/v1/geo_pb";
import { JobService, JobState } from "@/gen/geosint/jobs/v1/jobs_pb";
import { useAuth } from "@/lib/auth/auth-context";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";
import {
  buildMetocWindowSeries,
  computeMobilitySummaries,
  computeViewshed,
  DEFAULT_ACTIVE_SUB_LAYERS,
  type ImagerySensorMode,
  OBSERVER_POSTS,
  type SubLayerId,
  type VehicleMobilityMode,
} from "@/lib/tactical-layers";
import {
  createTileTransformRequest,
  ensurePmtilesProtocol,
  fetchAuthenticatedTile,
} from "@/lib/tiles";
import type { TacticalPointFeature } from "@/mocks/fixtures/tactical-data";
import { type AoiBox, MapCanvas } from "./map-canvas";
import { MapControlsDock } from "./map-controls-dock";
import { MapCorrelationPanel } from "./map-correlation-panel";

export function MapView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const transport = useTransport();
  const { session } = useAuth();
  const caseId = useCaseSession((s) => s.caseId);

  const busNarrativeId = useSelectionBus((s) => s.narrativeId);
  const setBusNarrative = useSelectionBus((s) => s.setNarrative);
  const timeRange = useSelectionBus((s) => s.timeRange);
  const setTimeRange = useSelectionBus((s) => s.setTimeRange);
  const selectEntities = useSelectionBus((s) => s.selectEntities);

  const [activeSubLayers, setActiveSubLayers] = useState<Set<SubLayerId>>(
    () => new Set(DEFAULT_ACTIVE_SUB_LAYERS),
  );
  const [sensorMode, setSensorMode] = useState<ImagerySensorMode>("optical");
  const [showSatellite, setShowSatellite] = useState(true);
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(3);
  const [bandPreset, setBandPreset] = useState<BandPreset>(BandPreset.TRUE_COLOR);
  const [satelliteOpacity, setSatelliteOpacity] = useState(0.85);
  const [compareMode, setCompareMode] = useState(false);
  const [swipePercent, setSwipePercent] = useState(50);

  const [observerId, setObserverId] = useState<string>(OBSERVER_POSTS[0]?.id ?? "op-bukit-412");
  const [viewshedRangeKm, setViewshedRangeKm] = useState<number>(8);
  const [mobilityMode, setMobilityMode] = useState<VehicleMobilityMode>("wheeled4x4");
  const [selectedFeature, setSelectedFeature] = useState<TacticalPointFeature | null>(null);

  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showEvents, setShowEvents] = useState(true);
  const [includeLowConfidence, setIncludeLowConfidence] = useState(false);

  const [selectedClusterId, setSelectedClusterId] = useState<string | null>("cluster-pantai-timur");
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>("ent-event-1");

  const [detectingChange, setDetectingChange] = useState(false);
  const [changeProgress, setChangeProgress] = useState<number | null>(null);
  const [changePolygons, setChangePolygons] = useState<ChangePolygon[]>([]);
  const [actionError, setActionError] = useState<unknown>(null);

  const [drawingAoi, setDrawingAoi] = useState(false);
  const [aoi, setAoi] = useState<AoiBox | null>(null);
  const [allEntities, setAllEntities] = useState<Entity[]>([]);

  const handleSelectTacticalPoint = useCallback(
    (feature: TacticalPointFeature) => {
      setSelectedFeature(feature);
      if (feature.entityId) selectEntities([feature.entityId]);
    },
    [selectEntities],
  );

  useEffect(() => {
    ensurePmtilesProtocol();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    const client = createClient(EntityService, transport);
    const load = async () => {
      const items: Entity[] = [];
      try {
        for await (const res of client.searchEntities(
          { query: "", page: { pageSize: 500 } },
          { signal: abort.signal },
        )) {
          if (cancelled) return;
          if (res.entity) items.push(res.entity);
        }
        if (!cancelled) setAllEntities(items);
      } catch {
        // Primary RPC queries handle transport errors.
      }
    };
    void load();
    return () => {
      cancelled = true;
      abort.abort();
    };
  }, [transport]);

  const handleSensorModeChange = (mode: ImagerySensorMode) => {
    setSensorMode(mode);
    setShowSatellite(true);
    const mapSub: Record<ImagerySensorMode, SubLayerId> = {
      optical: "1a",
      sar: "1b",
      uav: "1c",
      thermal: "1d",
    };
    setActiveSubLayers((prev) => {
      const next = new Set(prev);
      next.add(mapSub[mode]);
      return next;
    });
  };

  const toggleSubLayer = (id: SubLayerId, checked: boolean) => {
    setActiveSubLayers((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
    if (checked) {
      if (id === "1b") setSensorMode("sar");
      else if (id === "1c") setSensorMode("uav");
      else if (id === "1d") setSensorMode("thermal");
      else if (id === "1a") setSensorMode("optical");
    }
  };

  const narratives = useMemo(
    () => allEntities.filter((e) => e.type === EntityType.NARRATIVE),
    [allEntities],
  );
  const activeNarrativeId = busNarrativeId ?? narratives[0]?.id ?? "ent-nar-001";

  const bboxMsg = useMemo(() => (aoi ? create(BoundingBoxSchema, aoi) : undefined), [aoi]);
  const occurredAfter = useMemo(
    () => (timeRange ? timestampFromDate(new Date(timeRange.afterMs)) : undefined),
    [timeRange],
  );
  const occurredBefore = useMemo(
    () => (timeRange ? timestampFromDate(new Date(timeRange.beforeMs)) : undefined),
    [timeRange],
  );

  const scenesQuery = useQuery(GeoService.method.listSatelliteScenes, { maxCloudPct: 30 });
  const scenes = scenesQuery.data?.scenes ?? [];
  const safeSceneIdx = Math.min(selectedSceneIndex, Math.max(0, scenes.length - 1));
  const activeSceneId = scenes[safeSceneIdx]?.sceneId ?? "scene-2026-11-02";
  const beforeSceneId = scenes[0]?.sceneId ?? "scene-2026-09-12";

  const afterLayerQuery = useQuery(GeoService.method.getSatelliteLayer, {
    sceneId: activeSceneId,
    preset: bandPreset,
  });
  const beforeLayerQuery = useQuery(GeoService.method.getSatelliteLayer, {
    sceneId: beforeSceneId,
    preset: BandPreset.TRUE_COLOR,
  });

  const afterTileUrl =
    afterLayerQuery.data?.layer?.tileUrlTemplate ?? "/assets/satellite/after-true-color.png";
  const beforeTileUrl =
    beforeLayerQuery.data?.layer?.tileUrlTemplate ?? "/assets/satellite/before-true-color.png";

  useEffect(() => {
    if (!showSatellite) return;
    const abort = new AbortController();
    const transform = createTileTransformRequest({
      getAccessToken: () => session.accessToken,
      getCaseId: () => caseId,
      gatewayOrigin: import.meta.env.VITE_GATEWAY_URL || undefined,
    });
    void fetchAuthenticatedTile(afterTileUrl, transform, abort.signal).catch(() => {});
    return () => abort.abort();
  }, [afterTileUrl, showSatellite, session.accessToken, caseId]);

  const eventsQuery = useQuery(GeoService.method.listEvents, {
    bbox: bboxMsg,
    occurredAfter,
    occurredBefore,
    page: { pageSize: 100 },
  });

  const heatmapQuery = useQuery(GeoService.method.getHeatmap, {
    bbox: bboxMsg,
    occurredAfter,
    occurredBefore,
    narrativeId: activeNarrativeId,
    resolution: 7,
    includeLowConfidence,
  });

  const clustersQuery = useQuery(GeoService.method.getActivityClusters, {
    bbox: bboxMsg,
    occurredAfter,
    occurredBefore,
    narrativeId: activeNarrativeId,
    minMembers: 2,
  });

  const correlationQuery = useQuery(GeoService.method.correlateWithEvents, {
    anchor: { case: "narrativeId", value: activeNarrativeId },
    topK: 5,
  });

  const activeObserver = useMemo(
    () =>
      OBSERVER_POSTS.find((o) => o.id === observerId) ?? {
        id: "op-bukit-412",
        code: "OP-412",
        nameKey: "map.terrain.opBukit412" as const,
        lat: 4.186,
        lon: 117.752,
        groundElevM: 412,
        defaultTowerM: 12,
      },
    [observerId],
  );
  const viewshed = useMemo(
    () => computeViewshed(activeObserver, activeObserver.defaultTowerM, viewshedRangeKm),
    [activeObserver, viewshedRangeKm],
  );
  const mobilitySummaries = useMemo(() => computeMobilitySummaries(mobilityMode), [mobilityMode]);
  const currentMetoc = useMemo(() => {
    const series = buildMetocWindowSeries("WITA");
    return series[11] ?? series[0];
  }, []);

  const runDetectChange = async () => {
    setActionError(null);
    setDetectingChange(true);
    setChangeProgress(0.45);
    try {
      const jobClient = createClient(JobService, transport);
      const geoClient = createClient(GeoService, transport);
      const reqMsg = create(DetectChangeRequestSchema, {
        beforeSceneId,
        afterSceneId: activeSceneId,
        bbox: bboxMsg,
      });
      const started = await jobClient.startJob({
        request: anyPack(DetectChangeRequestSchema, reqMsg),
      });
      if (started.job?.jobId) {
        const polled = await jobClient.getJob({ jobId: started.job.jobId });
        setChangeProgress(polled.job?.progress ?? 1);
        if (polled.job?.state === JobState.SUCCEEDED && polled.job.result.case === "inlineResult") {
          const unpacked = anyUnpack(polled.job.result.value, DetectChangeResponseSchema);
          if (unpacked?.result) {
            setChangePolygons(unpacked.result.polygons);
            return;
          }
        }
      }
      const direct = await geoClient.detectChange(reqMsg);
      setChangePolygons(direct.result?.polygons ?? []);
    } catch (err) {
      setActionError(err);
    } finally {
      setDetectingChange(false);
    }
  };

  const exportAoi = async () => {
    if (!aoi) return;
    setActionError(null);
    const geojson = JSON.stringify(
      {
        type: "Feature",
        properties: { sectorId: activeNarrativeId, caseId },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [aoi.minLon, aoi.minLat],
              [aoi.maxLon, aoi.minLat],
              [aoi.maxLon, aoi.maxLat],
              [aoi.minLon, aoi.maxLat],
              [aoi.minLon, aoi.minLat],
            ],
          ],
        },
      },
      null,
      2,
    );
    try {
      const caseClient = createClient(CaseService, transport);
      await caseClient.createTaskingFile({
        expiresInHours: 72,
        jobs: [
          create(TaskingJobSchema, {
            kind: TaskingJobKind.AREA,
            areaGeojson: geojson,
            satellite: true,
            events: true,
          }),
        ],
      });
      const blob = new Blob([geojson], { type: "application/geo+json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `geosint-aoi-${caseId ?? "case"}.geojson`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err);
    }
  };

  const visibleLocations = useMemo(
    () =>
      allEntities.filter((e) => {
        if (e.type !== EntityType.LOCATION || !e.location) return false;
        if (!includeLowConfidence && (e.confidence?.score ?? 1) < 0.5) return false;
        if (
          aoi &&
          (e.location.lon < aoi.minLon ||
            e.location.lon > aoi.maxLon ||
            e.location.lat < aoi.minLat ||
            e.location.lat > aoi.maxLat)
        ) {
          return false;
        }
        return true;
      }),
    [allEntities, includeLowConfidence, aoi],
  );

  const entityNamesById = useMemo(
    () => new Map(allEntities.map((e) => [e.id, e.displayName])),
    [allEntities],
  );
  const events = eventsQuery.data?.events ?? [];
  const eventsById = useMemo(() => new Map(events.map((e) => [e.eventId, e])), [events]);
  const clusters = clustersQuery.data?.clusters ?? [];
  const selectedCluster =
    clusters.find((c) => c.clusterId === selectedClusterId) ?? clusters[0] ?? null;
  const heatmapCells = heatmapQuery.data?.cells ?? [];
  const heatmapTotal = heatmapCells.reduce((sum, c) => sum + Number(c.count), 0);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{t("views.map.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("views.map.description")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {timeRange ? (
            <span
              data-testid="active-time-filter"
              className="inline-flex h-6 items-center gap-1.5 rounded-sm border border-highlight bg-accent px-2 text-xs font-medium text-accent-foreground"
            >
              {t("map.timeFilterActive")}
              <button
                type="button"
                aria-label={t("map.clearTimeFilter")}
                onClick={() => setTimeRange(null)}
                className="hover:text-foreground"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </span>
          ) : null}
          <p
            data-testid="view-probe"
            className="text-xs font-medium text-muted-foreground tabular-nums"
          >
            {t("views.map.probe", { count: events.length })}
          </p>
        </div>
      </div>

      {eventsQuery.error ? <ErrorNotice error={eventsQuery.error} /> : null}
      {actionError ? <ErrorNotice error={actionError} /> : null}

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <div className="min-h-0 lg:col-span-3">
          <MapControlsDock
            narratives={narratives}
            selectedNarrativeId={activeNarrativeId}
            onNarrativeChange={(id) => setBusNarrative(id)}
            activeSubLayers={activeSubLayers}
            onToggleSubLayer={toggleSubLayer}
            onSetAllSubLayers={(ids) => setActiveSubLayers(new Set(ids))}
            sensorMode={sensorMode}
            onSensorModeChange={handleSensorModeChange}
            scenes={scenes}
            selectedSceneIndex={safeSceneIdx}
            onSceneIndexChange={setSelectedSceneIndex}
            bandPreset={bandPreset}
            onBandPresetChange={setBandPreset}
            satelliteOpacity={satelliteOpacity}
            onSatelliteOpacityChange={setSatelliteOpacity}
            showSatellite={showSatellite}
            onToggleSatellite={setShowSatellite}
            compareMode={compareMode}
            onToggleCompare={setCompareMode}
            detectingChange={detectingChange}
            changeProgress={changeProgress}
            changeCount={changePolygons.length}
            onRunDetectChange={() => void runDetectChange()}
            observerId={observerId}
            onObserverChange={setObserverId}
            viewshedRangeKm={viewshedRangeKm}
            onViewshedRangeChange={setViewshedRangeKm}
            mobilityMode={mobilityMode}
            onMobilityModeChange={setMobilityMode}
            showHeatmap={showHeatmap}
            onToggleHeatmap={setShowHeatmap}
            heatmapTotal={heatmapTotal}
            showClusters={showClusters}
            onToggleClusters={setShowClusters}
            showEvents={showEvents}
            onToggleEvents={setShowEvents}
            includeLowConfidence={includeLowConfidence}
            onToggleLowConfidence={setIncludeLowConfidence}
            drawingAoi={drawingAoi}
            aoi={aoi}
            onToggleDrawAoi={() => setDrawingAoi((d) => !d)}
            onApplyCorridorAoiPreset={() => {
              setAoi({
                minLon: 117.865,
                maxLon: 117.92,
                minLat: 4.09,
                maxLat: 4.145,
              });
              setDrawingAoi(false);
            }}
            onClearAoi={() => {
              setAoi(null);
              setDrawingAoi(false);
            }}
            onExportAoi={() => void exportAoi()}
          />
        </div>

        <div className="min-h-96 lg:col-span-6">
          <MapCanvas
            activeSubLayers={activeSubLayers}
            sensorMode={sensorMode}
            showSatellite={showSatellite}
            afterTileUrl={afterTileUrl}
            beforeTileUrl={beforeTileUrl}
            satelliteOpacity={satelliteOpacity}
            bandPreset={bandPreset}
            compareMode={compareMode}
            swipePercent={swipePercent}
            onSwipeChange={setSwipePercent}
            viewshed={viewshed}
            showHeatmap={showHeatmap}
            heatmapCells={heatmapCells}
            showClusters={showClusters}
            clusters={clusters}
            selectedClusterId={selectedCluster?.clusterId ?? null}
            onSelectCluster={(cluster) => {
              setSelectedClusterId(cluster.clusterId);
              selectEntities(cluster.memberEntityIds);
            }}
            showEvents={showEvents}
            events={events}
            highlightedEventId={highlightedEventId}
            onSelectEvent={(eventId) => setHighlightedEventId(eventId)}
            locations={visibleLocations}
            onSelectLocation={(entityId) => {
              selectEntities([entityId]);
              if (caseId) void navigate(`/cases/${caseId}/entity/${entityId}`);
            }}
            selectedFeatureId={selectedFeature?.id ?? null}
            onSelectTacticalPoint={handleSelectTacticalPoint}
            changePolygons={changePolygons}
            drawingAoi={drawingAoi}
            aoi={aoi}
            onAoiChange={(next) => {
              setAoi(next);
              setDrawingAoi(false);
            }}
          />
        </div>

        <div className="min-h-0 lg:col-span-3">
          {currentMetoc ? (
            <MapCorrelationPanel
              correlations={correlationQuery.data?.correlations ?? []}
              eventsById={eventsById}
              highlightedEventId={highlightedEventId}
              onHighlightEvent={setHighlightedEventId}
              selectedCluster={selectedCluster}
              entityNamesById={entityNamesById}
              selectedFeature={selectedFeature}
              viewshed={viewshed}
              mobilitySummaries={mobilitySummaries}
              currentMetoc={currentMetoc}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
