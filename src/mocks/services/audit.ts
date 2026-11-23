import { Code, type ConnectRouter } from "@connectrpc/connect";
import { AuditService } from "@/gen/geosint/audit/v1/audit_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

// Auditor role required (enforced in core; emulated here). Case-less: review spans cases (WQ-009).
export function registerAudit(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(AuditService, {
    listAuditRecords(req) {
      gw.check(req.ctx, { caseLess: true, role: "auditor" }, db);
      const records = db.auditRecords.filter(
        (r) => !req.filterCaseId || r.caseId === req.filterCaseId,
      );
      return { records, page: { totalEstimate: BigInt(records.length) } };
    },

    getAuditRecord(req) {
      gw.check(req.ctx, { caseLess: true, role: "auditor" }, db);
      const record = db.auditRecords.find((r) => r.id === req.id);
      if (!record) throw gw.error(Code.NotFound, "audit record not found");
      return { record };
    },
  });
}
