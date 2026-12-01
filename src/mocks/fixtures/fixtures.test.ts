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
import { TACTICAL_LINES, TACTICAL_POINTS, TACTICAL_POLYGONS } from "./tactical-data";

function bytes<S extends DescMessage>(schema: S, items: MessageShape<S>[]): number[][] {
  return items.map((item) => Array.from(toBinary(schema, item)));
}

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

describe("buildFixtureDb (7-layer tactical GEOSINT without anonymous profiling)", () => {
  it("builds the same db twice, byte for byte", () => {
    expect(serialize(buildFixtureDb())).toEqual(serialize(buildFixtureDb()));
  });

  it("gives every entity and relationship a confidence and at least one source", () => {
    const db = buildFixtureDb();

    expect(db.entities.length).toBeGreaterThan(0);
    for (const item of [...db.entities, ...db.relationships]) {
      expect(item.confidence, item.id).toBeDefined();
      expect(item.confidence?.score ?? 0, item.id).toBeGreaterThan(0);
      expect(item.sources.length, item.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("marks every source reference isDummy (CLAUDE.md rule 4)", () => {
    const db = buildFixtureDb();

    const sources = [
      ...db.entities.flatMap((e) => e.sources),
      ...db.relationships.flatMap((r) => r.sources),
      ...db.geoEvents.flatMap((e) => e.sources),
      ...db.timelineEvents.flatMap((e) => e.sources),
    ];

    expect(sources.length).toBeGreaterThan(0);
    expect(sources.filter((s) => !s.isDummy)).toEqual([]);
  });

  it("configures sourceModes as dummy so the DUMMY indicator shows", () => {
    const db = buildFixtureDb();

    expect(db.sourceModes.length).toBeGreaterThan(0);
    expect(db.sourceModes.every((m) => m.mode === SourceMode.DUMMY)).toBe(true);
  });

  it("TC-701 holds zero social-media @handles, personal device profiling, or forbidden PII keys", () => {
    const db = buildFixtureDb();
    const keys = new Set<string>();
    for (const entity of db.entities) {
      expect(entity.displayName.startsWith("@")).toBe(false);
      expect(entity.attrs.handle).toBeUndefined();
      expect(entity.attrs.platform).toBeUndefined();
      for (const key of Object.keys(entity.attrs)) keys.add(key);
    }

    const forbidden = /nik|ktp|passport|paspor|plate|plat_|phone|telepon|msisdn|national|identity/i;
    expect([...keys].filter((key) => forbidden.test(key))).toEqual([]);
  });

  it("builds the three documented cases, with case-003 closed and not owned by the mock user", () => {
    const db = buildFixtureDb();

    expect(db.cases.map((c) => c.id)).toEqual(["case-001", "case-002", "case-003"]);
    expect(db.cases[2]?.members.some((m) => m.userId === "mock-user")).toBe(false);
  });

  it("TC-011 seeds tactical GEOSINT entities and 7-layer map spatial features", () => {
    const db = buildFixtureDb();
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
    expect(TACTICAL_POLYGONS.length).toBeGreaterThan(8);
    expect(TACTICAL_LINES.length).toBeGreaterThan(10);
    expect(TACTICAL_POINTS.length).toBeGreaterThan(15);
  });
});
