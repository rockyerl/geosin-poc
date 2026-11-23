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

const SCORES = [0.62, 0.71, 0.78, 0.84, 0.91, 0.67, 0.75, 0.88];

export function buildFixtureDb(manifest: PersonaManifest): FixtureDb {
  const entities: Entity[] = [];
  const relationships: Relationship[] = [];
  let index = 0;

  const confidence = () =>
    create(ConfidenceSchema, {
      score: SCORES[index++ % SCORES.length],
      method: ConfidenceMethod.RULE,
    });
  const source = (connector: string, id: string) =>
    create(SourceRefSchema, {
      sourceId: id,
      connector,
      collectedAt: at(index),
      isDummy: true,
    });
  const link = (id: string, from: string, to: string, type: RelationshipType) =>
    relationships.push(
      create(RelationshipSchema, {
        id,
        fromId: from,
        toId: to,
        type,
        confidence: confidence(),
        sources: [source("records.person", id)],
        firstSeen: at(1),
        lastSeen: at(48),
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
          createdAt: at(0),
          updatedAt: at(0),
        }),
      );
      link(`rel-${personId}-${accountId}`, personId, accountId, RelationshipType.OWNS);
      link(`rel-${accountId}-${deviceId}`, accountId, deviceId, RelationshipType.USES_DEVICE);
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
          displayName: `Lokasi foto ${persona.persona_id}`,
          confidence: confidence(),
          sources: [source("x", locationId)],
          location: create(GeoPointSchema, { lat: gps.lat, lon: gps.lon }),
          createdAt: at(0),
          updatedAt: at(0),
        }),
      );
      link(`rel-${personId}-${locationId}`, personId, locationId, RelationshipType.LOCATED_AT);
    }
  }

  const member = (userId: string, role: CaseRole) =>
    create(CaseMemberSchema, { userId, role, addedAt: at(0) });
  const cases: Case[] = [
    create(CaseSchema, {
      id: "case-001",
      title: "Operasi Pesisir Utara (dummy)",
      description: "Kasus contoh dengan data dummy.",
      state: CaseState.OPEN,
      ownerId: "mock-user",
      members: [member("mock-user", CaseRole.OWNER)],
      createdAt: at(0),
      updatedAt: at(24),
    }),
    create(CaseSchema, {
      id: "case-002",
      title: "Kajian Jaringan Akun Lintas Platform Wilayah Timur (dummy)",
      description: "Judul panjang untuk menguji pemotongan teks.",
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
      description: "Kasus tertutup.",
      state: CaseState.CLOSED,
      ownerId: "other-user",
      members: [member("other-user", CaseRole.OWNER)],
      createdAt: at(2),
      updatedAt: at(26),
    }),
  ];

  const pinnedIds = ["ent-persona-a-person", "ent-persona-b-person"];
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
          markdown: "Akun persona-a aktif pada jam pagi dan malam.",
          authorId: "mock-user",
          createdAt: at(4),
        }),
        create(NoteSchema, {
          id: "note-002",
          version: 1,
          markdown: "Perangkat DP-7 muncul di dua akun.",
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
      purpose: "Pemeriksaan awal (dummy)",
      resultCount: i + 1,
      occurredAt: at(10 + i),
      zone: Zone.ANALYSIS,
    }),
  );

  const geoEvents = [0, 1, 2, 2].map((p, i) => {
    const gps = manifest.personas[p]?.photo_gps[0];
    return create(GeoEventSchema, {
      eventId: `ent-event-${i + 1}`,
      eventType: "protest",
      title: `Peristiwa dummy ${i + 1}`,
      location: create(GeoPointSchema, { lat: gps?.lat ?? 0, lon: gps?.lon ?? 0 }),
      occurredAt: at(20 + i),
      sources: [source("gdelt", `ent-event-${i + 1}`)],
    });
  });

  const timelineEvents = pinnedIds.flatMap((entityId) =>
    [0, 1].map((n) =>
      create(TimelineEventSchema, {
        id: `tl-${entityId}-${n}`,
        entityId,
        kind: TimelineEventKind.POST,
        occurredAt: at(30 + n * 6),
        summary: `Unggahan dummy ${n + 1}`,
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
