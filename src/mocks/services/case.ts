import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import {
  CaseMemberSchema,
  CaseRole,
  CaseSchema,
  CaseService,
  CaseState,
  PinnedEntitySchema,
  type SavedLayout,
  SavedLayoutSchema,
} from "@/gen/geosint/cases/v1/cases_pb";
import { ObjectRefSchema } from "@/gen/geosint/common/v1/common_pb";
import { hasRole } from "@/lib/auth/roles";
import { TITLE_MAX } from "@/lib/case-session";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

const CREATED_AT = new Date(FIXTURE_BASE_MS);

export function registerCase(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  let nextId = 100;
  let nextLayoutId = 1;
  const layoutsByCase = new Map<string, SavedLayout[]>();

  router.service(CaseService, {
    listCases(req) {
      gw.check(req.ctx, { caseLess: true }, db);
      const me = gw.session();
      const supervisor = !!me && hasRole(me.roles, "supervisor");
      const cases = db.cases.filter((c) => {
        if (c.state === CaseState.CLOSED && !req.includeClosed) return false;
        return supervisor || c.members.some((m) => m.userId === me?.userId);
      });
      return { cases };
    },

    createCase(req) {
      gw.check(req.ctx, { caseLess: true }, db);
      const me = gw.session();
      if (!me) throw gw.error(Code.Unauthenticated, "no session");
      if (!req.title.trim() || [...req.title].length > TITLE_MAX) {
        throw gw.error(Code.InvalidArgument, "title is required and at most 200 characters");
      }
      const created = create(CaseSchema, {
        id: `case-${nextId++}`,
        title: req.title,
        description: req.description,
        state: CaseState.OPEN,
        ownerId: me.userId,
        members: [
          create(CaseMemberSchema, {
            userId: me.userId,
            role: CaseRole.OWNER,
            addedAt: timestampFromDate(CREATED_AT),
          }),
        ],
        createdAt: timestampFromDate(CREATED_AT),
        updatedAt: timestampFromDate(CREATED_AT),
      });
      db.cases.push(created);
      return { caseInfo: created };
    },

    getCase(req) {
      gw.check(req.ctx, {}, db);
      const caseId = req.ctx?.caseId ?? "";
      return {
        caseInfo: db.cases.find((c) => c.id === caseId),
        pins: db.pins.get(caseId) ?? [],
        notes: db.notes.get(caseId) ?? [],
        layouts: layoutsByCase.get(caseId) ?? [],
      };
    },

    pinEntity(req) {
      gw.check(req.ctx, {}, db);
      const me = gw.session();
      if (!req.entityId.trim()) throw gw.error(Code.InvalidArgument, "entityId is required");
      const caseId = req.ctx?.caseId ?? "";
      const existing = db.pins.get(caseId) ?? [];
      const found = existing.find((p) => p.entityId === req.entityId);
      if (found) return { pin: found };
      const pin = create(PinnedEntitySchema, {
        entityId: req.entityId,
        pinnedBy: me?.userId ?? "mock-user",
        pinnedAt: timestampFromDate(CREATED_AT),
      });
      db.pins.set(caseId, [...existing, pin]);
      return { pin };
    },

    unpinEntity(req) {
      gw.check(req.ctx, {}, db);
      const caseId = req.ctx?.caseId ?? "";
      const existing = db.pins.get(caseId) ?? [];
      db.pins.set(
        caseId,
        existing.filter((p) => p.entityId !== req.entityId),
      );
      return {};
    },

    getDownloadUrl(req) {
      gw.check(req.ctx, {}, db);
      const obj = req.object;
      if (!obj?.key) throw gw.error(Code.InvalidArgument, "object reference is required");
      return {
        url: `/mock-gateway/objects/${obj.bucket}/${obj.key}?sha256=${obj.sha256.slice(0, 16)}`,
      };
    },

    saveLayout(req) {
      gw.check(req.ctx, {}, db);
      if (!req.name.trim() || !req.layoutJson.trim()) {
        throw gw.error(Code.InvalidArgument, "name and layoutJson are required");
      }
      const me = gw.session();
      const caseId = req.ctx?.caseId ?? "";
      const list = layoutsByCase.get(caseId) ?? [];
      const id = req.layoutId.trim() || `layout-${nextLayoutId++}`;
      const saved = create(SavedLayoutSchema, {
        id,
        name: req.name.trim(),
        layoutJson: req.layoutJson,
        authorId: me?.userId ?? "mock-user",
        savedAt: timestampFromDate(CREATED_AT),
      });
      layoutsByCase.set(caseId, [...list.filter((l) => l.id !== id), saved]);
      return { layout: saved };
    },

    getLayout(req) {
      gw.check(req.ctx, {}, db);
      const caseId = req.ctx?.caseId ?? "";
      const found = (layoutsByCase.get(caseId) ?? []).find((l) => l.id === req.layoutId);
      if (!found) throw gw.error(Code.NotFound, "layout not found");
      return { layout: found };
    },

    createTaskingFile(req) {
      gw.check(req.ctx, {}, db);
      if (req.jobs.length === 0)
        throw gw.error(Code.InvalidArgument, "at least one tasking job is required");
      return {
        file: create(ObjectRefSchema, {
          bucket: "geosint-tasking-dummy",
          key: `tasking/${req.ctx?.caseId ?? "case"}/aoi-tasking.json`,
          sha256: "a".repeat(64),
          sizeBytes: 1024n,
          contentType: "application/geo+json",
        }),
        signature: create(ObjectRefSchema, {
          bucket: "geosint-tasking-dummy",
          key: `tasking/${req.ctx?.caseId ?? "case"}/aoi-tasking.sig`,
          sha256: "b".repeat(64),
          sizeBytes: 128n,
          contentType: "application/octet-stream",
        }),
      };
    },
  });
}
