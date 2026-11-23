import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import {
  CaseMemberSchema,
  CaseRole,
  CaseSchema,
  CaseService,
  CaseState,
} from "@/gen/geosint/cases/v1/cases_pb";
import { hasRole } from "@/lib/auth/roles";
import { TITLE_MAX } from "@/lib/case-session";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

const CREATED_AT = new Date(FIXTURE_BASE_MS);

export function registerCase(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  let nextId = 100;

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
      };
    },
  });
}
