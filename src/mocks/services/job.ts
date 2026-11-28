import { create } from "@bufbuild/protobuf";
import { anyPack, timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import { DetectChangeResponseSchema } from "@/gen/geosint/geo/v1/geo_pb";
import {
  JobService,
  JobState,
  type JobStatus,
  JobStatusSchema,
} from "@/gen/geosint/jobs/v1/jobs_pb";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";
import { buildCorridorChangeResponse } from "./geo";

export function registerJob(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  let seq = 1;
  const jobs = new Map<string, { status: JobStatus; polls: number }>();

  router.service(JobService, {
    startJob(req) {
      gw.check(req.ctx, {}, db);
      const id = `intel:job-${String(seq++).padStart(4, "0")}`;
      const now = timestampFromDate(new Date(FIXTURE_BASE_MS));
      const status = create(JobStatusSchema, {
        jobId: id,
        kind: req.request?.typeUrl ?? "geosint.geo.v1.DetectChangeRequest",
        state: JobState.RUNNING,
        progress: 0.45,
        caseId: req.ctx?.caseId ?? "",
        createdAt: now,
        updatedAt: now,
      });
      jobs.set(id, { status, polls: 0 });
      return { job: status };
    },

    getJob(req) {
      gw.check(req.ctx, {}, db);
      const entry = jobs.get(req.jobId);
      if (!entry) throw gw.error(Code.NotFound, "job not found");
      entry.polls += 1;
      if (entry.polls >= 1) {
        const packed = anyPack(DetectChangeResponseSchema, buildCorridorChangeResponse());
        entry.status = create(JobStatusSchema, {
          ...entry.status,
          state: JobState.SUCCEEDED,
          progress: 1,
          result: { case: "inlineResult", value: packed },
        });
      }
      return { job: entry.status };
    },
  });
}
