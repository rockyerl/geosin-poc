import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { type AuditRecord, AuditRecordSchema } from "@/gen/geosint/audit/v1/audit_pb";
import {
  type Case,
  CaseMemberSchema,
  CaseRole,
  CaseSchema,
  CaseState,
  type Note,
  NoteSchema,
  type PinnedEntity,
  PinnedEntitySchema,
} from "@/gen/geosint/cases/v1/cases_pb";
import {
  ConfidenceMethod,
  ConfidenceSchema,
  GeoPointSchema,
  ObjectRefSchema,
  SignalKind,
  SignalSchema,
  SourceRefSchema,
  Zone,
} from "@/gen/geosint/common/v1/common_pb";
import {
  type Entity,
  EntitySchema,
  EntityType,
  type Relationship,
  RelationshipSchema,
  RelationshipType,
} from "@/gen/geosint/entity/v1/entity_pb";
import { type GeoEvent, GeoEventSchema } from "@/gen/geosint/geo/v1/geo_pb";
import {
  RecordType,
  SourceMode,
  type SourceModeEntry,
  SourceModeEntrySchema,
} from "@/gen/geosint/records/v1/records_pb";
import {
  type TimelineEvent,
  TimelineEventKind,
  TimelineEventSchema,
} from "@/gen/geosint/timeline/v1/timeline_pb";
import type { PersonaManifest } from "./personas";

export interface FixtureDb {
  cases: Case[];
  entities: Entity[];
  relationships: Relationship[];
  pins: Map<string, PinnedEntity[]>;
  notes: Map<string, Note[]>;
  auditRecords: AuditRecord[];
  geoEvents: GeoEvent[];
  timelineEvents: TimelineEvent[];
  sourceModes: SourceModeEntry[];
}

// Fixed base time so two builds are identical (no Date.now, no Math.random).
export const FIXTURE_BASE_MS = Date.UTC(2026, 10, 1);
const HOUR_MS = 3_600_000;
const at = (hours: number) => timestampFromDate(new Date(FIXTURE_BASE_MS + hours * HOUR_MS));

const SCORES = [0.74, 0.82, 0.88, 0.91, 0.79, 0.85, 0.68, 0.93];

export function buildFixtureDb(manifest: PersonaManifest): FixtureDb {
  const entities: Entity[] = [];
  const relationships: Relationship[] = [];
  let index = 0;

  const deterministicHex64 = (seed: string) => {
    let acc = "";
    for (let i = 0; acc.length < 64; i++) {
      let h = 2166136261 ^ i;
      for (let c = 0; c < seed.length; c++) {
        h ^= seed.charCodeAt(c);
        h = Math.imul(h, 16777619);
      }
      acc += (h >>> 0).toString(16).padStart(8, "0");
    }
    return acc.slice(0, 64);
  };

  const confidence = (
    method: ConfidenceMethod = ConfidenceMethod.RULE,
    explicitScore?: number,
    signalKind: SignalKind = SignalKind.NETWORK,
    detail = "Korelasi atribut dan jejak aktivitas lintas sumber",
  ) => {
    const score = explicitScore ?? SCORES[index++ % SCORES.length];
    return create(ConfidenceSchema, {
      score,
      method,
      modelVersion: method === ConfidenceMethod.ML_MODEL ? "geosint-correlator-v1.4" : "",
      signals: [
        create(SignalSchema, {
          kind: signalKind,
          weight: score,
          detail,
        }),
      ],
    });
  };
  const source = (connector: string, id: string) =>
    create(SourceRefSchema, {
      sourceId: id,
      connector,
      rawObject: create(ObjectRefSchema, {
        bucket: "geosint-raw-dummy",
        key: `${connector}/${id}.json`,
        sha256: deterministicHex64(`${connector}:${id}`),
        sizeBytes: 2048n,
        contentType: "application/json",
      }),
      collectedAt: at(index),
      isDummy: true,
    });
  const link = (
    id: string,
    from: string,
    to: string,
    type: RelationshipType,
    connector = "intel.graph",
    score?: number,
  ) =>
    relationships.push(
      create(RelationshipSchema, {
        id,
        fromId: from,
        toId: to,
        type,
        confidence: confidence(ConfidenceMethod.RULE, score),
        sources: [source(connector, id)],
        firstSeen: at(6),
        lastSeen: at(46),
      }),
    );

  // Unified GEOSINT scenario: Northern Coastal Corridor (Subang–Patimban).
  entities.push(
    create(EntitySchema, {
      id: "ent-nar-001",
      type: EntityType.NARRATIVE,
      displayName: "Isu Gangguan Logistik Koridor Pesisir Utara (dummy)",
      confidence: confidence(
        ConfidenceMethod.ML_MODEL,
        0.89,
        SignalKind.NARRATIVE_OVERLAP,
        "Kemiripan klaster semantik dan simhash unggahan pada 6 akun aktif",
      ),
      sources: [source("intel.narrative", "ent-nar-001"), source("telegram", "ent-nar-001-tg")],
      attrs: {
        lang: "id",
        simhash64: "a4f19c02e81b77d0",
        topic_cluster: "coastal_corridor_logistics",
      },
      createdAt: at(2),
      updatedAt: at(36),
    }),
    create(EntitySchema, {
      id: "ent-nar-002",
      type: EntityType.NARRATIVE,
      displayName: "Isu Pembukaan Lahan Dermaga Timur (dummy)",
      confidence: confidence(ConfidenceMethod.STATISTICAL, 0.78),
      sources: [source("intel.narrative", "ent-nar-002")],
      attrs: {
        lang: "id",
        simhash64: "b7d20e44c91a33f1",
        topic_cluster: "east_berth_clearing",
      },
      createdAt: at(4),
      updatedAt: at(30),
    }),
    create(EntitySchema, {
      id: "ent-media-001",
      type: EntityType.MEDIA,
      displayName: "Unggahan Seruan Blokade Koridor Pesisir (dummy)",
      confidence: confidence(ConfidenceMethod.RULE, 0.91),
      sources: [source("telegram", "ent-media-001")],
      attrs: {
        kind: "post",
        lang: "id",
        content_sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        simhash64: "a4f19c02e81b77d0",
      },
      createdAt: at(30),
      updatedAt: at(30),
    }),
  );

  // Corridor locations (including one low-confidence < 0.5 location for Spec 004 FR-009).
  const corridorLocations = [
    {
      id: "ent-loc-dermaga",
      name: "Zona Dermaga Koridor Pesisir Utara",
      lat: -6.245,
      lon: 107.905,
      score: 0.92,
      method: ConfidenceMethod.RULE,
    },
    {
      id: "ent-loc-simpang",
      name: "Persilangan Distribusi Jalur Pantura",
      lat: -6.288,
      lon: 107.862,
      score: 0.86,
      method: ConfidenceMethod.RULE,
    },
    {
      id: "ent-loc-tambak",
      name: "Sektor Tambak Timur Pesisir",
      lat: -6.256,
      lon: 107.934,
      score: 0.84,
      method: ConfidenceMethod.STATISTICAL,
    },
    {
      id: "ent-loc-relai-est",
      name: "Titik Relai Sinyal Barat (estimasi)",
      lat: -6.221,
      lon: 107.815,
      score: 0.38,
      method: ConfidenceMethod.STATISTICAL,
    },
  ] as const;

  for (const loc of corridorLocations) {
    entities.push(
      create(EntitySchema, {
        id: loc.id,
        type: EntityType.LOCATION,
        displayName: loc.name,
        confidence: confidence(loc.method, loc.score),
        sources: [source("intel.geo", loc.id)],
        location: create(GeoPointSchema, { lat: loc.lat, lon: loc.lon }),
        createdAt: at(1),
        updatedAt: at(24),
      }),
    );
  }

  // Shared relay device linking two personas for multi-hop actor network analysis.
  entities.push(
    create(EntitySchema, {
      id: "ent-device-shared-01",
      type: EntityType.DEVICE,
      displayName: "Dummyphone Relay-X1",
      confidence: confidence(ConfidenceMethod.RULE, 0.87),
      sources: [source("telegram", "ent-device-shared-01")],
      attrs: {
        device_make: "Dummyphone",
        device_model: "Relay-X1",
        device_serial: "DUMMY-SN-0099",
      },
      createdAt: at(2),
      updatedAt: at(34),
    }),
  );

  for (const persona of manifest.personas) {
    const personId = `ent-${persona.persona_id}-person`;
    const deviceId = `ent-${persona.persona_id}-device`;
    const locationId = `ent-${persona.persona_id}-location`;
    const gps = persona.photo_gps[0];

    entities.push(
      create(EntitySchema, {
        id: personId,
        type: EntityType.PERSON,
        displayName: persona.display_names[0],
        confidence: confidence(),
        sources: [source("records.person", personId)],
        createdAt: at(0),
        updatedAt: at(0),
      }),
    );

    for (const [platform, handle] of Object.entries(persona.handles)) {
      const accountId = `ent-${persona.persona_id}-acct-${platform}`;
      entities.push(
        create(EntitySchema, {
          id: accountId,
          type: EntityType.ACCOUNT,
          displayName: handle,
          confidence: confidence(),
          sources: [source(platform, accountId)],
          attrs: { platform, handle },
          location: gps ? create(GeoPointSchema, { lat: gps.lat, lon: gps.lon }) : undefined,
          createdAt: at(0),
          updatedAt: at(35),
        }),
      );
      link(`rel-${personId}-${accountId}`, personId, accountId, RelationshipType.OWNS, platform);
      link(
        `rel-${accountId}-${deviceId}`,
        accountId,
        deviceId,
        RelationshipType.USES_DEVICE,
        platform,
      );
      link(
        `rel-${accountId}-nar-001`,
        accountId,
        "ent-nar-001",
        RelationshipType.SHARES_CONTENT,
        platform,
        0.88,
      );
      link(
        `rel-${accountId}-media-001`,
        accountId,
        "ent-media-001",
        RelationshipType.SHARES_CONTENT,
        platform,
        0.85,
      );
    }

    entities.push(
      create(EntitySchema, {
        id: deviceId,
        type: EntityType.DEVICE,
        displayName: `${persona.device.make} ${persona.device.model}`,
        confidence: confidence(),
        sources: [source("telegram", deviceId)],
        attrs: {
          device_make: persona.device.make,
          device_model: persona.device.model,
          device_serial: persona.device.serial,
        },
        createdAt: at(0),
        updatedAt: at(0),
      }),
    );

    if (gps) {
      entities.push(
        create(EntitySchema, {
          id: locationId,
          type: EntityType.LOCATION,
          displayName: `Titik Observasi ${persona.persona_id.toUpperCase()}`,
          confidence: confidence(),
          sources: [source("x", locationId)],
          location: create(GeoPointSchema, { lat: gps.lat, lon: gps.lon }),
          createdAt: at(0),
          updatedAt: at(0),
        }),
      );
      link(`rel-${personId}-${locationId}`, personId, locationId, RelationshipType.LOCATED_AT, "x");
    }
  }

  // Ground events correlated with narrative surge and satellite land-cover changes.
  const eventSpecs = [
    {
      id: "ent-event-1",
      eventType: "protest",
      title: "Blokade Akses Logistik Dermaga Utara (dummy)",
      lat: -6.2465,
      lon: 107.9035,
      hour: 36,
      connector: "gdelt",
    },
    {
      id: "ent-event-2",
      eventType: "land_clearing",
      title: "Pembukaan Lahan Sektor Tambak Timur (dummy)",
      lat: -6.256,
      lon: 107.934,
      hour: 28,
      connector: "sentinel2",
    },
    {
      id: "ent-event-3",
      eventType: "disruption",
      title: "Hambatan Distribusi Koridor Pantura (dummy)",
      lat: -6.288,
      lon: 107.862,
      hour: 40,
      connector: "gdelt",
    },
    {
      id: "ent-event-4",
      eventType: "gathering",
      title: "Konsolidasi Lapangan Koridor Barat (dummy)",
      lat: -6.269,
      lon: 107.881,
      hour: 44,
      connector: "gdelt",
    },
  ] as const;

  const geoEvents: GeoEvent[] = [];
  for (const ev of eventSpecs) {
    const point = create(GeoPointSchema, { lat: ev.lat, lon: ev.lon });
    const src = source(ev.connector, ev.id);
    entities.push(
      create(EntitySchema, {
        id: ev.id,
        type: EntityType.EVENT,
        displayName: ev.title,
        confidence: confidence(ConfidenceMethod.RULE, 0.9),
        sources: [src],
        attrs: { event_type: ev.eventType },
        location: point,
        createdAt: at(ev.hour),
        updatedAt: at(ev.hour),
      }),
    );
    geoEvents.push(
      create(GeoEventSchema, {
        eventId: ev.id,
        eventType: ev.eventType,
        title: ev.title,
        location: point,
        occurredAt: at(ev.hour),
        sources: [src],
      }),
    );
  }

  // Cross-actor coordination, shared relay device, and event/location links.
  link(
    "rel-shared-dev-a",
    "ent-persona-a-acct-telegram",
    "ent-device-shared-01",
    RelationshipType.USES_DEVICE,
    "telegram",
    0.87,
  );
  link(
    "rel-shared-dev-b",
    "ent-persona-b-acct-telegram",
    "ent-device-shared-01",
    RelationshipType.USES_DEVICE,
    "telegram",
    0.86,
  );
  link(
    "rel-coactive-ab",
    "ent-persona-a-acct-telegram",
    "ent-persona-b-acct-telegram",
    RelationshipType.CO_ACTIVE_WITH,
    "intel.coactivity",
    0.91,
  );
  link(
    "rel-coactive-bc",
    "ent-persona-b-acct-telegram",
    "ent-persona-c-acct-telegram",
    RelationshipType.CO_ACTIVE_WITH,
    "intel.coactivity",
    0.84,
  );
  link(
    "rel-b-nar-002",
    "ent-persona-b-acct-telegram",
    "ent-nar-002",
    RelationshipType.SHARES_CONTENT,
    "telegram",
    0.81,
  );
  link(
    "rel-nar1-loc",
    "ent-nar-001",
    "ent-loc-dermaga",
    RelationshipType.MENTIONS,
    "intel.narrative",
    0.89,
  );
  link(
    "rel-nar1-ev1",
    "ent-nar-001",
    "ent-event-1",
    RelationshipType.MENTIONS,
    "intel.narrative",
    0.9,
  );
  link(
    "rel-nar2-ev2",
    "ent-nar-002",
    "ent-event-2",
    RelationshipType.MENTIONS,
    "intel.narrative",
    0.82,
  );
  link(
    "rel-c-ev1",
    "ent-persona-c-person",
    "ent-event-1",
    RelationshipType.PARTICIPATED_IN,
    "gdelt",
    0.76,
  );

  const member = (userId: string, role: CaseRole) =>
    create(CaseMemberSchema, { userId, role, addedAt: at(0) });
  const cases: Case[] = [
    create(CaseSchema, {
      id: "case-001",
      title: "Operasi Koridor Pesisir Utara (dummy)",
      description:
        "Korelasi konsentrasi akun narasi, kejadian lapangan, dan perubahan citra satelit koridor pesisir utara.",
      state: CaseState.OPEN,
      ownerId: "mock-user",
      members: [member("mock-user", CaseRole.OWNER)],
      createdAt: at(0),
      updatedAt: at(36),
    }),
    create(CaseSchema, {
      id: "case-002",
      title: "Pemantauan Alur Logistik Kepulauan Timur (dummy)",
      description: "Pemantauan pola pergerakan dan klaster narasi lintasan timur.",
      state: CaseState.OPEN,
      ownerId: "mock-user",
      members: [member("mock-user", CaseRole.OWNER)],
      createdAt: at(1),
      updatedAt: at(25),
    }),
    // Not visible to analysts: only a supervisor sees it (ASSUMPTION CQ-001).
    create(CaseSchema, {
      id: "case-003",
      title: "Arsip Pemantauan 2025 (dummy)",
      description: "Arsip pemantauan selesai.",
      state: CaseState.CLOSED,
      ownerId: "other-user",
      members: [member("other-user", CaseRole.OWNER)],
      createdAt: at(2),
      updatedAt: at(26),
    }),
  ];

  const pinnedIds = [
    "ent-nar-001",
    "ent-persona-a-acct-telegram",
    "ent-persona-b-acct-telegram",
    "ent-persona-c-acct-telegram",
  ];
  const pins = new Map<string, PinnedEntity[]>([
    [
      "case-001",
      pinnedIds.map((entityId) =>
        create(PinnedEntitySchema, { entityId, pinnedBy: "mock-user", pinnedAt: at(3) }),
      ),
    ],
  ]);

  const notes = new Map<string, Note[]>([
    [
      "case-001",
      [
        create(NoteSchema, {
          id: "note-001",
          version: 1,
          markdown: "Lonjakan akun penyebar narasi koridor pesisir terjadi 4 jam sebelum blokade.",
          authorId: "mock-user",
          createdAt: at(4),
        }),
        create(NoteSchema, {
          id: "note-002",
          version: 1,
          markdown: "Perangkat Relay-X1 menghubungkan kanal amplifikasi A dan B.",
          authorId: "mock-user",
          createdAt: at(5),
        }),
      ],
    ],
  ]);

  const actions = [
    "geosint.entity.v1.EntityService/SearchEntities",
    "geosint.entity.v1.EntityService/GetEntity",
    "geosint.cases.v1.CaseService/GetCase",
    "geosint.graph.v1.GraphService/Expand",
    "geosint.timeline.v1.TimelineService/GetTimeline",
    "geosint.geo.v1.GeoService/ListEvents",
  ];
  const auditRecords = actions.map((action, i) =>
    create(AuditRecordSchema, {
      id: `audit-${String(i + 1).padStart(3, "0")}`,
      requestId: `mock-req-${String(i + 1).padStart(6, "0")}`,
      caseId: "case-001",
      userId: "mock-user",
      action,
      targetRefs: [],
      purpose: "Pemantauan korelasi narasi, kejadian lapangan, dan citra satelit (dummy)",
      resultCount: i + 1,
      occurredAt: at(10 + i),
      zone: Zone.ANALYSIS,
    }),
  );

  // Coordinated activity bursts across pinned entities (13:00–15:00 UTC / 20:00–22:00 WIB).
  const burstHours = [13, 14, 32, 33, 34, 35];
  const timelineEvents = pinnedIds.flatMap((entityId, entityIdx) =>
    burstHours.map((hour, n) =>
      create(TimelineEventSchema, {
        id: `tl-${entityId}-${n}`,
        entityId,
        kind: n % 2 === 0 ? TimelineEventKind.POST : TimelineEventKind.SHARE,
        occurredAt: at(hour + (n === 5 ? entityIdx : 0)),
        relatedEntityId: "ent-nar-001",
        summary: `Aktivitas penyebaran narasi koridor pesisir #${n + 1} (dummy)`,
        sources: [source("telegram", `tl-${entityId}-${n}`)],
      }),
    ),
  );

  const sourceModes = [RecordType.PERSON, RecordType.PHONE].map((type) =>
    create(SourceModeEntrySchema, {
      type,
      mode: SourceMode.DUMMY,
      changedAt: at(0),
      changedBy: "system",
    }),
  );

  return {
    cases,
    entities,
    relationships,
    pins,
    notes,
    auditRecords,
    geoEvents,
    timelineEvents,
    sourceModes,
  };
}
