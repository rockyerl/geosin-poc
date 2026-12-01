import { create } from "@bufbuild/protobuf";
import { timestampDate, timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import { gridDisk, latLngToCell } from "h3-js";
import {
  ConfidenceMethod,
  ConfidenceSchema,
  GeoPointSchema,
  ObjectRefSchema,
  PageResponseSchema,
  SignalKind,
  SignalSchema,
} from "@/gen/geosint/common/v1/common_pb";
import { EntityType } from "@/gen/geosint/entity/v1/entity_pb";
import {
  ActivityClusterSchema,
  BandPreset,
  BoundingBoxSchema,
  CellScheme,
  ChangePolygonSchema,
  ChangeResultSchema,
  ChangeType,
  type DetectChangeResponse,
  DetectChangeResponseSchema,
  EventCorrelationSchema,
  GeoService,
  HeatmapCellSchema,
  RasterLayerSchema,
  SatelliteSceneSchema,
} from "@/gen/geosint/geo/v1/geo_pb";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export const THEATER_BOUNDS = {
  minLon: 117.68,
  minLat: 4.04,
  maxLon: 117.94,
  maxLat: 4.22,
};

const HOUR_MS = 3_600_000;
const sceneTime = (isoUtc: string) => timestampFromDate(new Date(isoUtc));

function inBounds(
  lat: number,
  lon: number,
  bbox?: { minLon: number; minLat: number; maxLon: number; maxLat: number },
): boolean {
  if (!bbox || (bbox.minLon === 0 && bbox.maxLon === 0 && bbox.minLat === 0 && bbox.maxLat === 0)) {
    return true;
  }
  return lon >= bbox.minLon && lon <= bbox.maxLon && lat >= bbox.minLat && lat <= bbox.maxLat;
}

function inTimeWindow(
  ms: number,
  after?: { seconds: bigint; nanos: number },
  before?: { seconds: bigint; nanos: number },
): boolean {
  if (after && ms < timestampDate(after as Parameters<typeof timestampDate>[0]).getTime()) {
    return false;
  }
  if (before && ms >= timestampDate(before as Parameters<typeof timestampDate>[0]).getTime()) {
    return false;
  }
  return true;
}

export function buildCorridorChangeResponse(): DetectChangeResponse {
  return create(DetectChangeResponseSchema, {
    result: create(ChangeResultSchema, {
      changeScore: 0.91,
      confidence: create(ConfidenceSchema, {
        score: 0.91,
        method: ConfidenceMethod.ML_MODEL,
        modelVersion: "geosint-multisensor-change-v2.4",
        signals: [
          create(SignalSchema, {
            kind: SignalKind.PLACE_MENTION,
            weight: 0.91,
            detail:
              "Bukaan kanopi baru Bukit 412 (-0.46 NDVI), perluasan apron pantai timur (+0.39 NDBI), dan perubahan alur muara",
          }),
        ],
      }),
      polygons: [
        create(ChangePolygonSchema, {
          type: ChangeType.VEGETATION_LOSS,
          areaM2: 164_200,
          score: 0.93,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [117.752, 4.184],
                [117.773, 4.182],
                [117.771, 4.169],
                [117.75, 4.171],
                [117.752, 4.184],
              ],
            ],
          }),
        }),
        create(ChangePolygonSchema, {
          type: ChangeType.BUILT_UP_GAIN,
          areaM2: 96_800,
          score: 0.89,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [117.874, 4.122],
                [117.893, 4.12],
                [117.891, 4.106],
                [117.872, 4.108],
                [117.874, 4.122],
              ],
            ],
          }),
        }),
        create(ChangePolygonSchema, {
          type: ChangeType.WATER_CHANGE,
          areaM2: 38_500,
          score: 0.82,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [117.884, 4.149],
                [117.904, 4.147],
                [117.902, 4.138],
                [117.882, 4.14],
                [117.884, 4.149],
              ],
            ],
          }),
        }),
      ],
    }),
  });
}

const SCENES = [
  {
    id: "scene-2026-09-12",
    sensor: "WorldView-3 / Sentinel-2 VHR Optik",
    iso: "2026-09-12T02:45:00Z",
    cloudPct: 7.2,
    isBefore: true,
    tile: "/assets/satellite/before-true-color.png",
  },
  {
    id: "scene-2026-10-08",
    sensor: "Capella X-Band / Sentinel-1 SAR",
    iso: "2026-10-08T14:20:00Z",
    cloudPct: 0.0,
    isBefore: false,
    tile: "/assets/satellite/sar-all-weather.png",
  },
  {
    id: "scene-2026-10-24",
    sensor: "UAV Taktis EO/Ortofoto 4.5cm",
    iso: "2026-10-24T01:30:00Z",
    cloudPct: 3.5,
    isBefore: false,
    tile: "/assets/satellite/uav-orthophoto.png",
  },
  {
    id: "scene-2026-11-02",
    sensor: "Sentinel-2B MSI + SWIR/TIR",
    iso: "2026-11-02T02:50:00Z",
    cloudPct: 4.1,
    isBefore: false,
    tile: "/assets/satellite/after-true-color.png",
  },
] as const;

function tilePathFor(sceneId: string, preset: BandPreset): string {
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[3];
  if (scene.id === "scene-2026-10-08") return scene.tile;
  if (scene.id === "scene-2026-10-24") return scene.tile;
  if (preset === BandPreset.NDVI) return "/assets/satellite/after-ndvi.png";
  if (preset === BandPreset.NDBI) return "/assets/satellite/after-ndbi.png";
  return scene.isBefore
    ? "/assets/satellite/before-true-color.png"
    : "/assets/satellite/after-true-color.png";
}

export function registerGeo(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(GeoService, {
    listEvents(req) {
      gw.check(req.ctx, {}, db);
      const allowedTypes = req.eventTypes.length > 0 ? new Set(req.eventTypes) : null;
      const events = db.geoEvents.filter((ev) => {
        if (allowedTypes && !allowedTypes.has(ev.eventType)) return false;
        if (ev.location && !inBounds(ev.location.lat, ev.location.lon, req.bbox)) return false;
        const ms = ev.occurredAt ? timestampDate(ev.occurredAt).getTime() : FIXTURE_BASE_MS;
        return inTimeWindow(ms, req.occurredAfter, req.occurredBefore);
      });
      return {
        events,
        page: create(PageResponseSchema, { totalEstimate: BigInt(events.length) }),
      };
    },

    listSatelliteScenes(req) {
      gw.check(req.ctx, {}, db);
      const maxCloud = req.maxCloudPct > 0 ? req.maxCloudPct : 100;
      const scenes = SCENES.filter((s) => s.cloudPct <= maxCloud).map((s) =>
        create(SatelliteSceneSchema, {
          sceneId: s.id,
          sensor: s.sensor,
          acquiredAt: sceneTime(s.iso),
          cloudPct: s.cloudPct,
          footprintGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [THEATER_BOUNDS.minLon, THEATER_BOUNDS.minLat],
                [THEATER_BOUNDS.maxLon, THEATER_BOUNDS.minLat],
                [THEATER_BOUNDS.maxLon, THEATER_BOUNDS.maxLat],
                [THEATER_BOUNDS.minLon, THEATER_BOUNDS.maxLat],
                [THEATER_BOUNDS.minLon, THEATER_BOUNDS.minLat],
              ],
            ],
          }),
          assets: [
            create(ObjectRefSchema, {
              bucket: "geosint-imagery-dummy",
              key: `${s.id}.tif`,
              sha256: "0".repeat(64),
              sizeBytes: 67_108_864n,
              contentType: "image/tiff",
            }),
          ],
          availablePresets: [BandPreset.TRUE_COLOR, BandPreset.NDVI, BandPreset.NDBI],
        }),
      );
      return {
        scenes,
        page: create(PageResponseSchema, { totalEstimate: BigInt(scenes.length) }),
      };
    },

    getSatelliteLayer(req) {
      gw.check(req.ctx, {}, db);
      if (!req.sceneId) throw gw.error(Code.InvalidArgument, "sceneId is required");
      const preset = req.preset === BandPreset.UNSPECIFIED ? BandPreset.TRUE_COLOR : req.preset;
      return {
        layer: create(RasterLayerSchema, {
          tileUrlTemplate: `${tilePathFor(req.sceneId, preset)}?scene=${req.sceneId}&preset=${preset}`,
          bounds: create(BoundingBoxSchema, THEATER_BOUNDS),
          minZoom: 6,
          maxZoom: 16,
          attribution:
            "Citra multi-sensor sintetis © GEOSINT COP (dummy) · Basemap © OpenStreetMap contributors",
        }),
      };
    },

    detectChange(req) {
      gw.check(req.ctx, {}, db);
      if (!req.beforeSceneId || !req.afterSceneId) {
        throw gw.error(Code.InvalidArgument, "beforeSceneId and afterSceneId are required");
      }
      const full = buildCorridorChangeResponse();
      if (req.types.length > 0 && full.result) {
        const allowed = new Set(req.types);
        full.result.polygons = full.result.polygons.filter((p) => allowed.has(p.type));
      }
      return full;
    },

    getHeatmap(req) {
      gw.check(req.ctx, {}, db);
      const resolution = req.resolution >= 5 && req.resolution <= 8 ? req.resolution : 7;
      const windowFactor = req.occurredAfter || req.occurredBefore ? 0.62 : 1;
      const isNorthernRidge = req.narrativeId === "ent-nar-002";

      const hotspots = isNorthernRidge
        ? [
            { lat: 4.178, lon: 117.762, baseCount: 52, confidence: 0.9 },
            { lat: 4.176, lon: 117.792, baseCount: 34, confidence: 0.87 },
            ...(req.includeLowConfidence
              ? [{ lat: 4.174, lon: 117.724, baseCount: 14, confidence: 0.38 }]
              : []),
          ]
        : [
            { lat: 4.115, lon: 117.882, baseCount: 68, confidence: 0.93 },
            { lat: 4.132, lon: 117.905, baseCount: 46, confidence: 0.88 },
            { lat: 4.178, lon: 117.762, baseCount: 31, confidence: 0.85 },
            ...(req.includeLowConfidence
              ? [{ lat: 4.174, lon: 117.724, baseCount: 12, confidence: 0.38 }]
              : []),
          ];

      const cellMap = new Map<string, { count: number; confidence: number }>();
      for (const spot of hotspots) {
        if (!inBounds(spot.lat, spot.lon, req.bbox)) continue;
        const center = latLngToCell(spot.lat, spot.lon, resolution);
        const ring = gridDisk(center, 1);
        ring.forEach((cellId, idx) => {
          const weight = idx === 0 ? 1 : 0.45;
          const count = Math.max(2, Math.round(spot.baseCount * weight * windowFactor));
          const prev = cellMap.get(cellId);
          cellMap.set(cellId, {
            count: (prev?.count ?? 0) + count,
            confidence: prev ? Math.max(prev.confidence, spot.confidence) : spot.confidence,
          });
        });
      }

      const cells = [...cellMap.entries()].map(([cellId, v]) =>
        create(HeatmapCellSchema, {
          cellScheme: CellScheme.H3,
          cellId,
          count: BigInt(v.count),
          meanConfidence: v.confidence,
        }),
      );

      return {
        cells,
        confidence: create(ConfidenceSchema, {
          score: isNorthernRidge ? 0.88 : 0.92,
          method: ConfidenceMethod.STATISTICAL,
          modelVersion: "h3-tactical-density-v2.0",
        }),
      };
    },

    getActivityClusters(req) {
      gw.check(req.ctx, {}, db);
      const rawClusters = [
        {
          id: "cluster-pantai-timur",
          lat: 4.12,
          lon: 117.886,
          radiusKm: 2.2,
          firstHour: 28,
          lastHour: 38,
          members: ["ent-trk-ais-01", "ent-sig-bts-01", "ent-loc-obvit-bbm", "ent-event-1"],
          score: 0.92,
        },
        {
          id: "cluster-bukit-utara",
          lat: 4.176,
          lon: 117.772,
          radiusKm: 1.9,
          firstHour: 26,
          lastHour: 36,
          members: ["ent-force-red-1", "ent-sig-gsm-cp1", "ent-img-sar-01", "ent-event-2"],
          score: 0.89,
        },
        {
          id: "cluster-koridor-selatan",
          lat: 4.092,
          lon: 117.836,
          radiusKm: 1.7,
          firstHour: 30,
          lastHour: 42,
          members: ["ent-loc-medevac", "ent-hum-idp-01", "ent-hum-clan-01"],
          score: 0.86,
        },
      ];

      const clusters = rawClusters
        .filter((c) => {
          if (!inBounds(c.lat, c.lon, req.bbox)) return false;
          if (req.narrativeId === "ent-nar-002" && c.id === "cluster-koridor-selatan") return false;
          const startMs = FIXTURE_BASE_MS + c.firstHour * HOUR_MS;
          const endMs = FIXTURE_BASE_MS + c.lastHour * HOUR_MS;
          if (req.occurredAfter && endMs < timestampDate(req.occurredAfter).getTime()) return false;
          if (req.occurredBefore && startMs >= timestampDate(req.occurredBefore).getTime()) {
            return false;
          }
          return c.members.length >= (req.minMembers || 1);
        })
        .map((c) =>
          create(ActivityClusterSchema, {
            clusterId: c.id,
            centroid: create(GeoPointSchema, { lat: c.lat, lon: c.lon }),
            radiusKm: c.radiusKm,
            firstActivityAt: timestampFromDate(new Date(FIXTURE_BASE_MS + c.firstHour * HOUR_MS)),
            lastActivityAt: timestampFromDate(new Date(FIXTURE_BASE_MS + c.lastHour * HOUR_MS)),
            memberEntityIds: c.members,
            confidence: create(ConfidenceSchema, {
              score: c.score,
              method: ConfidenceMethod.STATISTICAL,
              signals: [
                create(SignalSchema, {
                  kind: SignalKind.CO_ACTIVITY,
                  weight: c.score,
                  detail:
                    "Konsentrasi sinyal SIGINT, trek AIS, dan anomali sensor dalam radius taktis",
                }),
              ],
            }),
          }),
        );

      return { clusters };
    },

    correlateWithEvents(req) {
      gw.check(req.ctx, {}, db);
      const anchorId = req.anchor.value ?? "ent-nar-001";
      const isNorthernRidge = anchorId === "ent-nar-002";

      const ranked = isNorthernRidge
        ? [
            { eventId: "ent-event-2", lagSeconds: 7_200n, strength: 0.94, score: 0.92 },
            { eventId: "ent-event-3", lagSeconds: 14_400n, strength: 0.82, score: 0.85 },
            { eventId: "ent-event-1", lagSeconds: 21_600n, strength: 0.78, score: 0.8 },
          ]
        : [
            { eventId: "ent-event-1", lagSeconds: 14_400n, strength: 0.94, score: 0.92 },
            { eventId: "ent-event-3", lagSeconds: 7_200n, strength: 0.87, score: 0.88 },
            { eventId: "ent-event-2", lagSeconds: -14_400n, strength: 0.81, score: 0.84 },
            { eventId: "ent-event-4", lagSeconds: 28_800n, strength: 0.66, score: 0.72 },
          ];

      const eventEntities = new Map(
        db.entities.filter((e) => e.type === EntityType.EVENT).map((e) => [e.id, e]),
      );
      const limit = req.topK > 0 ? req.topK : ranked.length;

      const correlations = ranked.slice(0, limit).flatMap((r) => {
        const ev = db.geoEvents.find((g) => g.eventId === r.eventId);
        if (!ev) return [];
        const ent = eventEntities.get(r.eventId);
        return [
          create(EventCorrelationSchema, {
            eventId: ev.eventId,
            eventType: ev.eventType,
            location: ev.location,
            occurredAt: ev.occurredAt,
            lagSeconds: r.lagSeconds,
            strength: r.strength,
            confidence: create(ConfidenceSchema, {
              score: r.score,
              method: ConfidenceMethod.STATISTICAL,
              modelVersion: "multisensor-spatiotemporal-v2.0",
              signals: [
                create(SignalSchema, {
                  kind: SignalKind.TEMPORAL_SYNC,
                  weight: r.strength,
                  detail: `Korelasi sensor taktis terhadap ${ent?.displayName ?? ev.title}`,
                }),
              ],
            }),
          }),
        ];
      });

      return { correlations };
    },
  });
}
