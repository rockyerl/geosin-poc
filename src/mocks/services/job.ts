import { Code, type ConnectRouter } from "@connectrpc/connect";
import { JobService } from "@/gen/geosint/jobs/v1/jobs_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerJob(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(JobService, {
    getJob(req) {
      gw.check(req.ctx, {}, db);
      // No jobs exist in the fixtures yet; every ID is unknown.
      throw gw.error(Code.NotFound, "job not found");
    },
  });
}
