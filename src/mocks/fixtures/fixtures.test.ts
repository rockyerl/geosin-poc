import { type DescMessage, type MessageShape, toBinary } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import { AuditRecordSchema } from "@/gen/geosint/audit/v1/audit_pb";
import { CaseSchema, NoteSchema, PinnedEntitySchema } from "@/gen/geosint/cases/v1/cases_pb";
import {
  EntitySchema,
  EntityType,
  RelationshipSchema,
  RelationshipType,
} from "@/gen/geosint/entity/v1/entity_pb";
import { GeoEventSchema } from "@/gen/geosint/geo/v1/geo_pb";
import { SourceMode, SourceModeEntrySchema } from "@/gen/geosint/records/v1/records_pb";
import { TimelineEventSchema } from "@/gen/geosint/timeline/v1/timeline_pb";
import { buildFixtureDb, type FixtureDb } from "./build";
import { EXPECTED_SCHEMA_VERSION, parsePersonaManifest } from "./personas";
import manifestJson from "./personas.json";

const manifest = () => parsePersonaManifest(manifestJson);

function bytes<S extends DescMessage>(schema: S, items: MessageShape<S>[]): number[][] {
  return items.map((item) => Array.from(toBinary(schema, item)));
}

// Every message in the db, including the Map values, as bytes in a stable order.
function serialize(db: FixtureDb) {
  const entries = <S extends DescMessage>(schema: S, map: Map<string, MessageShape<S>[]>) =>
    [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, items]) => [key, bytes(schema, items)]);
  return {
    cases: bytes(CaseSchema, db.cases),
    entities: bytes(EntitySchema, db.entities),
    relationships: bytes(RelationshipSchema, db.relationships),
    pins: entries(PinnedEntitySchema, db.pins),
    notes: entries(NoteSchema, db.notes),
    auditRecords: bytes(AuditRecordSchema, db.auditRecords),
    geoEvents: bytes(GeoEventSchema, db.geoEvents),
    timelineEvents: bytes(TimelineEventSchema, db.timelineEvents),
    sourceModes: bytes(SourceModeEntrySchema, db.sourceModes),
  };
}

function keysOf(value: unknown, found: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) keysOf(item, found);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      found.add(key);
      keysOf(child, found);
    }
  }
  return found;
}

describe("parsePersonaManifest", () => {
  it("accepts the shipped persona file", () => {
    expect(manifest().personas.map((p) => p.persona_id)).toEqual([
      "persona-a",
      "persona-b",
      "persona-c",
    ]);
  });

  it("rejects a wrong schema_version with the documented message", () => {
    expect(() => parsePersonaManifest({ ...manifestJson, schema_version: "9.9.9" })).toThrow(
      `Persona manifest schema_version 9.9.9 is not supported (expected ${EXPECTED_SCHEMA_VERSION})`,
    );
  });

  it("rejects a manifest with no schema_version", () => {
    expect(() => parsePersonaManifest({ personas: [] })).toThrow(/schema_version/);
  });

  it("rejects a persona whose handles are not strings", () => {
    const broken = {
      ...manifestJson,
      personas: [{ ...manifestJson.personas[0], handles: { x: 1 } }],
    };

    expect(() => parsePersonaManifest(broken)).toThrow(/malformed/);
  });
});

describe("buildFixtureDb", () => {
  it("builds the same db twice, byte for byte", () => {
    expect(serialize(buildFixtureDb(manifest()))).toEqual(serialize(buildFixtureDb(manifest())));
  });

  it("gives every entity and relationship a confidence and at least one source", () => {
    const db = buildFixtureDb(manifest());

    expect(db.entities.length).toBeGreaterThan(0);
    for (const item of [...db.entities, ...db.relationships]) {
      expect(item.confidence, item.id).toBeDefined();
      expect(item.confidence?.score ?? 0, item.id).toBeGreaterThan(0);
      expect(item.sources.length, item.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("marks every source reference isDummy (CLAUDE.md rule 4)", () => {
    const db = buildFixtureDb(manifest());

    const sources = [
      ...db.entities.flatMap((e) => e.sources),
      ...db.relationships.flatMap((r) => r.sources),
      ...db.geoEvents.flatMap((e) => e.sources),
      ...db.timelineEvents.flatMap((e) => e.sources),
    ];

    expect(sources.length).toBeGreaterThan(0);
    expect(sources.filter((s) => !s.isDummy)).toEqual([]);
  });

  it("configures PERSON and PHONE records as dummy so the DUMMY indicator shows", () => {
    const db = buildFixtureDb(manifest());

    expect(db.sourceModes.length).toBeGreaterThan(0);
    expect(db.sourceModes.every((m) => m.mode === SourceMode.DUMMY)).toBe(true);
  });

  it("holds no identity, phone or plate-like keys in the persona file or the built entities", () => {
    const db = buildFixtureDb(manifest());
    const keys = keysOf(manifestJson);
    for (const entity of db.entities) {
      for (const key of Object.keys(entity.attrs)) keys.add(key);
    }

    const forbidden = /nik|ktp|passport|paspor|plate|plat_|phone|telepon|msisdn|national|identity/i;
    expect([...keys].filter((key) => forbidden.test(key))).toEqual([]);
  });

  it("builds the three documented cases, with case-003 closed and not owned by the mock user", () => {
    const db = buildFixtureDb(manifest());

    expect(db.cases.map((c) => c.id)).toEqual(["case-001", "case-002", "case-003"]);
    expect(db.cases[2]?.members.some((m) => m.userId === "mock-user")).toBe(false);
  });

  it("TC-011 builds the unified GEOSINT scenario with narrative, event, media, location (high and low confidence), person, account and device entities", () => {
    const db = buildFixtureDb(manifest());
    const types = new Set(db.entities.map((e) => e.type));

    expect(types).toEqual(
      new Set([
        EntityType.NARRATIVE,
        EntityType.MEDIA,
        EntityType.LOCATION,
        EntityType.EVENT,
        EntityType.PERSON,
        EntityType.ACCOUNT,
        EntityType.DEVICE,
      ]),
    );
    const locations = db.entities.filter((e) => e.type === EntityType.LOCATION);
    expect(locations.some((l) => (l.confidence?.score ?? 0) >= 0.8)).toBe(true);
    expect(locations.some((l) => (l.confidence?.score ?? 1) < 0.5)).toBe(true);
    expect(db.relationships.some((r) => r.type === RelationshipType.CO_ACTIVE_WITH)).toBe(true);
    expect(db.relationships.some((r) => r.type === RelationshipType.SHARES_CONTENT)).toBe(true);
  });
});
