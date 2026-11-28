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

const CORRIDOR_BOUNDS = {
  minLon: 107.78,
  minLat: -6.34,
  maxLon: 107.98,
  maxLat: -6.18,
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
      changeScore: 0.88,
      confidence: create(ConfidenceSchema, {
        score: 0.88,
        method: ConfidenceMethod.ML_MODEL,
        modelVersion: "sat-change-unet-v2.1",
        signals: [
          create(SignalSchema, {
            kind: SignalKind.PLACE_MENTION,
            weight: 0.88,
            detail:
              "Penurunan indeks vegetasi NDVI (-0.42) dan kenaikan NDBI (+0.37) pada sektor timur",
          }),
        ],
      }),
      polygons: [
        create(ChangePolygonSchema, {
          type: ChangeType.VEGETATION_LOSS,
          areaM2: 148_500,
          score: 0.91,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [107.924, -6.248],
                [107.946, -6.251],
                [107.944, -6.266],
                [107.921, -6.263],
                [107.924, -6.248],
              ],
            ],
          }),
        }),
        create(ChangePolygonSchema, {
          type: ChangeType.BUILT_UP_GAIN,
          areaM2: 92_300,
          score: 0.87,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [107.896, -6.238],
                [107.915, -6.239],
                [107.914, -6.252],
                [107.895, -6.251],
                [107.896, -6.238],
              ],
            ],
          }),
        }),
        create(ChangePolygonSchema, {
          type: ChangeType.WATER_CHANGE,
          areaM2: 31_400,
          score: 0.79,
          geometryGeojson: JSON.stringify({
            type: "Polygon",
            coordinates: [
              [
                [107.908, -6.229],
                [107.925, -6.231],
                [107.923, -6.239],
                [107.906, -6.237],
                [107.908, -6.229],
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
    sensor: "Sentinel-2B MSI",
    iso: "2026-09-12T03:15:00Z",
    cloudPct: 8.4,
    isBefore: true,
  },
  {
    id: "scene-2026-10-04",
    sensor: "Landsat-9 OLI-2",
    iso: "2026-10-04T03:02:00Z",
    cloudPct: 11.2,
    isBefore: true,
  },
  {
    id: "scene-2026-10-22",
    sensor: "Sentinel-2A MSI",
    iso: "2026-10-22T03:15:00Z",
    cloudPct: 6.1,
    isBefore: false,
  },
  {
    id: "scene-2026-11-02",
    sensor: "Sentinel-2B MSI",
    iso: "2026-11-02T03:15:00Z",
    cloudPct: 4.3,
    isBefore: false,
  },
] as const;

function tilePathFor(sceneId: string, preset: BandPreset): string {
  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[3];
  if (preset === BandPreset.NDVI) return "/assets/satellite/after-ndvi.svg";
  if (preset === BandPreset.NDBI) return "/assets/satellite/after-ndbi.svg";
  return scene.isBefore
    ? "/assets/satellite/before-true-color.svg"
    : "/assets/satellite/after-true-color.svg";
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
                [CORRIDOR_BOUNDS.minLon, CORRIDOR_BOUNDS.minLat],
                [CORRIDOR_BOUNDS.maxLon, CORRIDOR_BOUNDS.minLat],
                [CORRIDOR_BOUNDS.maxLon, CORRIDOR_BOUNDS.maxLat],
                [CORRIDOR_BOUNDS.minLon, CORRIDOR_BOUNDS.maxLat],
                [CORRIDOR_BOUNDS.minLon, CORRIDOR_BOUNDS.minLat],
              ],
            ],
          }),
          assets: [
            create(ObjectRefSchema, {
              bucket: "geosint-imagery-dummy",
              key: `${s.id}.tif`,
              sha256: "0".repeat(64),
              sizeBytes: 52_428_800n,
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
          bounds: create(BoundingBoxSchema, CORRIDOR_BOUNDS),
          minZoom: 6,
          maxZoom: 14,
          attribution:
            "Citra satelit sintetis © GEOSINT POC (dummy) · Basemap © OpenStreetMap contributors",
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
      // Scale counts when a time window narrows the active burst or when switching narratives.
      const windowFactor = req.occurredAfter || req.occurredBefore ? 0.65 : 1;
      const isSecondary = req.narrativeId === "ent-nar-002";

      const hotspots = isSecondary
        ? [
            { lat: -6.256, lon: 107.934, baseCount: 38, confidence: 0.87 },
            { lat: -6.245, lon: 107.905, baseCount: 19, confidence: 0.81 },
          ]
        : [
            { lat: -6.245, lon: 107.905, baseCount: 64, confidence: 0.91 },
            { lat: -6.256, lon: 107.934, baseCount: 42, confidence: 0.86 },
            { lat: -6.288, lon: 107.862, baseCount: 29, confidence: 0.83 },
            ...(req.includeLowConfidence
              ? [{ lat: -6.221, lon: 107.815, baseCount: 11, confidence: 0.38 }]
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
          score: isSecondary ? 0.82 : 0.89,
          method: ConfidenceMethod.STATISTICAL,
          modelVersion: "h3-aggregator-v1.2",
        }),
      };
    },

    getActivityClusters(req) {
      gw.check(req.ctx, {}, db);
      const rawClusters = [
        {
          id: "cluster-dermaga-utara",
          lat: -6.2455,
          lon: 107.9045,
          radiusKm: 2.1,
          firstHour: 28,
          lastHour: 38,
          members: [
            "ent-persona-a-acct-telegram",
            "ent-persona-a-acct-x",
            "ent-persona-b-acct-telegram",
            "ent-nar-001",
          ],
          score: 0.91,
        },
        {
          id: "cluster-tambak-timur",
          lat: -6.2565,
          lon: 107.9335,
          radiusKm: 1.6,
          firstHour: 24,
          lastHour: 35,
          members: ["ent-persona-b-acct-telegram", "ent-persona-b-acct-x", "ent-nar-002"],
          score: 0.84,
        },
        {
          id: "cluster-simpang-pantura",
          lat: -6.2875,
          lon: 107.8625,
          radiusKm: 1.8,
          firstHour: 32,
          lastHour: 42,
          members: ["ent-persona-c-acct-telegram", "ent-persona-c-acct-x", "ent-persona-c-person"],
          score: 0.82,
        },
      ];

      const clusters = rawClusters
        .filter((c) => {
          if (!inBounds(c.lat, c.lon, req.bbox)) return false;
          if (req.narrativeId === "ent-nar-002" && c.id === "cluster-simpang-pantura") return false;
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
                  detail: "Konsentrasi akun penyebar narasi dalam radius spasial-temporal rapat",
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
      const isEastNarrative = anchorId === "ent-nar-002";

      const ranked = isEastNarrative
        ? [
            { eventId: "ent-event-2", lagSeconds: 7_200n, strength: 0.89, score: 0.88 },
            { eventId: "ent-event-1", lagSeconds: 21_600n, strength: 0.72, score: 0.76 },
            { eventId: "ent-event-4", lagSeconds: 28_800n, strength: 0.58, score: 0.65 },
          ]
        : [
            { eventId: "ent-event-1", lagSeconds: 14_400n, strength: 0.93, score: 0.91 },
            { eventId: "ent-event-3", lagSeconds: 25_200n, strength: 0.81, score: 0.83 },
            { eventId: "ent-event-2", lagSeconds: -10_800n, strength: 0.77, score: 0.79 },
            { eventId: "ent-event-4", lagSeconds: 36_000n, strength: 0.64, score: 0.69 },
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
              modelVersion: "spatiotemporal-lag-v1.1",
              signals: [
                create(SignalSchema, {
                  kind: SignalKind.TEMPORAL_SYNC,
                  weight: r.strength,
                  detail: `Korelasi lonjakan narasi terhadap ${ent?.displayName ?? ev.title}`,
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
