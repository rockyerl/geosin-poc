import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import { RecordsService, SourceModeEntrySchema } from "@/gen/geosint/records/v1/records_pb";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerRecords(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(RecordsService, {
    getSourceModes(req) {
      gw.check(req.ctx, {}, db);
      return { modes: db.sourceModes };
    },

    setSourceMode(req) {
      gw.check(req.ctx, { role: "admin" }, db);
      if (!req.reason.trim()) throw gw.error(Code.InvalidArgument, "reason is required");
      const entry = create(SourceModeEntrySchema, {
        type: req.type,
        mode: req.mode,
        changedAt: timestampFromDate(new Date(FIXTURE_BASE_MS)),
        changedBy: gw.session()?.userId ?? "",
      });
      const at = db.sourceModes.findIndex((m) => m.type === req.type);
      if (at >= 0) db.sourceModes[at] = entry;
      else db.sourceModes.push(entry);
      return { entry };
    },
  });
}
