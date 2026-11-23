import type { ConnectRouter } from "@connectrpc/connect";
import { TimelineService } from "@/gen/geosint/timeline/v1/timeline_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerTimeline(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(TimelineService, {
    getTimeline(req) {
      gw.check(req.ctx, {}, db);
      const ids = new Set(req.entityIds);
      return { events: db.timelineEvents.filter((e) => ids.has(e.entityId)) };
    },
  });
}
