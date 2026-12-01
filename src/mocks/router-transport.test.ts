import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import { AuditService } from "@/gen/geosint/audit/v1/audit_pb";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import { EntityService } from "@/gen/geosint/entity/v1/entity_pb";
import { GeoService } from "@/gen/geosint/geo/v1/geo_pb";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import { IntelligenceService } from "@/gen/geosint/intelligence/v1/intelligence_pb";
import { RecordsService, RecordType, SourceMode } from "@/gen/geosint/records/v1/records_pb";
import { TimelineService } from "@/gen/geosint/timeline/v1/timeline_pb";
import { REQUEST_ID_HEADER } from "@/lib/interceptors";
import { createTestApi, DEFAULT_PURPOSE } from "@/test/mock-api";

async function failure(promise: Promise<unknown>): Promise<ConnectError> {
  try {
    await promise;
  } catch (e) {
    return ConnectError.from(e);
  }
  throw new Error("expected the call to be rejected");
}

async function collect<T>(stream: AsyncIterable<T>): Promise<T[]> {
  const items: T[] = [];
  for await (const item of stream) items.push(item);
  return items;
}

describe("mock transport: case context", () => {
  it("serves ListCases without an open case", async () => {
    const api = createTestApi({ active: null });

    const res = await api.client(CaseService).listCases({});

    expect(res.cases.map((c) => c.id)).toEqual(["case-001", "case-002"]);
  });

  it("rejects a data RPC when no case is open", async () => {
    const api = createTestApi({ active: null });

    const error = await failure(api.client(CaseService).getCase({}));

    expect(error.code).toBe(Code.FailedPrecondition);
  });

  it("rejects a case that does not exist with NotFound and a request ID", async () => {
    const api = createTestApi({ active: { caseId: "case-999", purpose: DEFAULT_PURPOSE } });

    const error = await failure(api.client(CaseService).getCase({}));

    expect(error.code).toBe(Code.NotFound);
    expect(error.metadata.get(REQUEST_ID_HEADER)).toBe("mock-req-000001");
  });

  it("rejects an analyst who is not a member of the case with PermissionDenied", async () => {
    const api = createTestApi({ active: { caseId: "case-003", purpose: DEFAULT_PURPOSE } });

    const error = await failure(api.client(CaseService).getCase({}));

    expect(error.code).toBe(Code.PermissionDenied);
  });

  it("lets a supervisor open a case they are not a member of", async () => {
    const api = createTestApi({
      roles: ["supervisor"],
      active: { caseId: "case-003", purpose: DEFAULT_PURPOSE },
    });

    const res = await api.client(CaseService).getCase({});

    expect(res.caseInfo?.id).toBe("case-003");
  });
});

describe("mock transport: case visibility (CQ-001)", () => {
  it("shows an analyst only the cases they are a member of, even with closed cases included", async () => {
    const api = createTestApi({ active: null });

    const res = await api.client(CaseService).listCases({ includeClosed: true });

    expect(res.cases.map((c) => c.id)).not.toContain("case-003");
  });

  it("shows a supervisor the closed case-003 when closed cases are included", async () => {
    const api = createTestApi({ roles: ["supervisor"], active: null });

    const res = await api.client(CaseService).listCases({ includeClosed: true });

    expect(res.cases.map((c) => c.id)).toContain("case-003");
  });

  it("hides closed cases from a supervisor unless asked for", async () => {
    const api = createTestApi({ roles: ["supervisor"], active: null });

    const res = await api.client(CaseService).listCases({});

    expect(res.cases.map((c) => c.id)).not.toContain("case-003");
  });
});

describe("mock transport: creating a case", () => {
  it("creates a case with a deterministic ID owned by the signed-in user", async () => {
    const api = createTestApi({ active: null });
    const cases = api.client(CaseService);

    const created = await cases.createCase({ title: "Kasus uji (dummy)", description: "" });

    expect(created.caseInfo?.id).toBe("case-100");
    expect(created.caseInfo?.ownerId).toBe("mock-user");
    expect((await cases.listCases({})).cases.map((c) => c.id)).toContain("case-100");
  });

  it.each([
    ["an empty title", ""],
    ["a blank title", "   "],
    ["a title over 200 characters", "x".repeat(201)],
  ])("rejects %s with InvalidArgument", async (_name, title) => {
    const api = createTestApi({ active: null });

    const error = await failure(api.client(CaseService).createCase({ title, description: "" }));

    expect(error.code).toBe(Code.InvalidArgument);
  });
});

describe("mock transport: roles and request IDs", () => {
  it("rejects an analyst calling ListAuditRecords with PermissionDenied carrying a mock request ID", async () => {
    const api = createTestApi({ roles: ["analyst"] });

    const error = await failure(
      api.client(AuditService).listAuditRecords({ filterCaseId: "case-001" }),
    );

    expect(error.code).toBe(Code.PermissionDenied);
    expect(error.metadata.get(REQUEST_ID_HEADER)).toBe("mock-req-000001");
  });

  it("numbers request IDs in order on a fresh transport, so runs are repeatable", async () => {
    const api = createTestApi({ roles: ["analyst"] });
    const audit = api.client(AuditService);

    const first = await failure(audit.listAuditRecords({}));
    const second = await failure(audit.listAuditRecords({}));

    expect([first, second].map((e) => e.metadata.get(REQUEST_ID_HEADER))).toEqual([
      "mock-req-000001",
      "mock-req-000002",
    ]);
  });

  it("lets an auditor read the audit records of the case", async () => {
    const api = createTestApi({ roles: ["auditor"] });

    const res = await api.client(AuditService).listAuditRecords({ filterCaseId: "case-001" });

    expect(res.records).toHaveLength(6);
  });

  it("lets an auditor read audit records across cases with no case open (WQ-009)", async () => {
    const api = createTestApi({ roles: ["auditor"], active: null });

    const res = await api.client(AuditService).listAuditRecords({});

    expect(res.records.length).toBeGreaterThanOrEqual(6);
  });

  it("still rejects an analyst reading audit records with no case open", async () => {
    const api = createTestApi({ roles: ["analyst"], active: null });

    const error = await failure(api.client(AuditService).listAuditRecords({}));

    expect(error.code).toBe(Code.PermissionDenied);
  });

  it("rejects an analyst changing a source mode with PermissionDenied", async () => {
    const api = createTestApi({ roles: ["analyst"] });

    const error = await failure(
      api.client(RecordsService).setSourceMode({
        type: RecordType.PERSON,
        mode: SourceMode.DUMMY,
        reason: "uji",
      }),
    );

    expect(error.code).toBe(Code.PermissionDenied);
  });

  it("rejects an admin changing a source mode without a reason with InvalidArgument", async () => {
    const api = createTestApi({ roles: ["admin"] });

    const error = await failure(
      api.client(RecordsService).setSourceMode({
        type: RecordType.PERSON,
        mode: SourceMode.DUMMY,
        reason: "  ",
      }),
    );

    expect(error.code).toBe(Code.InvalidArgument);
  });
});

describe("mock transport: fixture data for case-001", () => {
  const api = () => createTestApi({ roles: ["analyst", "auditor"] });

  it("streams entities from SearchEntities", async () => {
    const results = await collect(
      api()
        .client(EntityService)
        .searchEntities({ query: "", page: { pageSize: 500 } }),
    );

    expect(results.length).toBeGreaterThan(0);
  });

  it("filters SearchEntities by display name, case-insensitively", async () => {
    const results = await collect(
      api()
        .client(EntityService)
        .searchEntities({ query: "SEBATIK", page: { pageSize: 500 } }),
    );

    expect(results.length).toBeGreaterThan(0);
    for (const { entity } of results) {
      expect(entity?.displayName.toLowerCase()).toContain("sebatik");
    }
  });

  it("keeps isDummy on every source of the entities it returns", async () => {
    const results = await collect(
      api()
        .client(EntityService)
        .searchEntities({ query: "", page: { pageSize: 500 } }),
    );

    const sources = results.flatMap((r) => r.entity?.sources ?? []);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.every((s) => s.isDummy)).toBe(true);
  });

  it("returns the notes and pins from GetCase", async () => {
    const res = await api().client(CaseService).getCase({});

    expect(res.notes.length).toBeGreaterThan(0);
    expect(res.pins.length).toBeGreaterThan(0);
  });

  it("returns a network around the pinned entities from Expand", async () => {
    const pins = (await api().client(CaseService).getCase({})).pins.map((p) => p.entityId);

    const res = await api().client(GraphService).expand({ seedIds: pins, depth: 1 });

    expect(res.network?.entities.length).toBeGreaterThan(0);
    expect(res.network?.relationships.length).toBeGreaterThan(0);
  });

  it("returns events for the pinned entities from GetTimeline", async () => {
    const pins = (await api().client(CaseService).getCase({})).pins.map((p) => p.entityId);

    const res = await api()
      .client(TimelineService)
      .getTimeline({ entityIds: pins, bucketSeconds: 3600 });

    expect(res.events.length).toBeGreaterThan(0);
  });

  it("returns events from ListEvents", async () => {
    const res = await api()
      .client(GeoService)
      .listEvents({ page: { pageSize: 100 } });

    expect(res.events.length).toBeGreaterThan(0);
  });

  it("returns the audit records of the case to an auditor", async () => {
    const res = await api().client(AuditService).listAuditRecords({ filterCaseId: "case-001" });

    expect(res.records.length).toBeGreaterThan(0);
  });

  it("reports at least one dummy source mode from GetSourceModes", async () => {
    const res = await api().client(RecordsService).getSourceModes({});

    expect(res.modes.some((m) => m.mode === SourceMode.DUMMY)).toBe(true);
  });

  it("answers NotFound for an unknown entity", async () => {
    const error = await failure(api().client(EntityService).getEntity({ id: "ent-missing" }));

    expect(error.code).toBe(Code.NotFound);
  });
});

describe("mock transport: services not built yet", () => {
  it("answers Unimplemented for an intelligence RPC", async () => {
    const api = createTestApi();

    const error = await failure(api.client(IntelligenceService).classifyNarrative({}));

    expect(error.code).toBe(Code.Unimplemented);
  });
});
