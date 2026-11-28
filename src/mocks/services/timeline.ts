import { create } from "@bufbuild/protobuf";
import { timestampDate, timestampFromDate } from "@bufbuild/protobuf/wkt";
import { Code, type ConnectRouter } from "@connectrpc/connect";
import { PageResponseSchema } from "@/gen/geosint/common/v1/common_pb";
import {
  ActivityBucketSchema,
  EntityActivitySchema,
  OverlapWindowSchema,
  TimelineService,
} from "@/gen/geosint/timeline/v1/timeline_pb";
import { FIXTURE_BASE_MS, type FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerTimeline(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(TimelineService, {
    getTimeline(req) {
      gw.check(req.ctx, {}, db);
      if (req.entityIds.length > 50) {
        throw gw.error(Code.InvalidArgument, "at most 50 entity IDs are allowed");
      }

      const ids = new Set(req.entityIds);
      const bucketSec =
        req.bucketSeconds === 300 || req.bucketSeconds === 3600 || req.bucketSeconds === 86400
          ? req.bucketSeconds
          : 3600;
      const bucketMs = bucketSec * 1000;

      const afterMs = req.occurredAfter
        ? timestampDate(req.occurredAfter).getTime()
        : FIXTURE_BASE_MS;
      const beforeMs = req.occurredBefore
        ? timestampDate(req.occurredBefore).getTime()
        : FIXTURE_BASE_MS + 48 * 3_600_000;

      const events = db.timelineEvents.filter((ev) => {
        if (!ids.has(ev.entityId)) return false;
        const ms = ev.occurredAt ? timestampDate(ev.occurredAt).getTime() : FIXTURE_BASE_MS;
        return ms >= afterMs && ms < beforeMs;
      });

      const activeEntitiesByBucket = new Map<number, Set<string>>();

      const activities = req.entityIds.map((entityId, entityOffset) => {
        const entityEvents = events.filter((ev) => ev.entityId === entityId);
        const countsByStart = new Map<number, number>();
        const histogram = Array.from({ length: 168 }, () => 0);

        for (const ev of entityEvents) {
          const ms = ev.occurredAt ? timestampDate(ev.occurredAt).getTime() : FIXTURE_BASE_MS;
          const bucketStart = Math.floor(ms / bucketMs) * bucketMs;
          countsByStart.set(bucketStart, (countsByStart.get(bucketStart) ?? 0) + 1);

          const activeSet = activeEntitiesByBucket.get(bucketStart) ?? new Set<string>();
          activeSet.add(entityId);
          activeEntitiesByBucket.set(bucketStart, activeSet);

          const dt = new Date(ms);
          // Monday = 0 .. Sunday = 6 in UTC (timeline.proto EntityActivity.hour_of_week_histogram).
          const dow = (dt.getUTCDay() + 6) % 7;
          const hour = dt.getUTCHours();
          const slot = dow * 24 + hour;
          histogram[slot] = (histogram[slot] ?? 0) + 2;
        }

        // Seed deterministic weekly rhythm slots in UTC (13:00–14:00 UTC = 20:00–21:00 WIB)
        // even for entities without explicit TimelineEvent rows so every entity shows a clear pattern.
        for (let dow = 0; dow < 7; dow++) {
          const baseHour = (13 + (entityOffset % 2)) % 24;
          const slot = dow * 24 + baseHour;
          histogram[slot] = (histogram[slot] ?? 0) + 3;
        }

        const buckets = [...countsByStart.entries()]
          .sort(([a], [b]) => a - b)
          .map(([startMs, count]) =>
            create(ActivityBucketSchema, {
              start: timestampFromDate(new Date(startMs)),
              count,
            }),
          );

        return create(EntityActivitySchema, {
          entityId,
          buckets,
          hourOfWeekHistogram: histogram,
        });
      });

      const overlaps = req.overlap
        ? [...activeEntitiesByBucket.entries()]
            .filter(([, set]) => set.size >= 2)
            .sort(([a], [b]) => a - b)
            .map(([startMs, set]) =>
              create(OverlapWindowSchema, {
                start: timestampFromDate(new Date(startMs)),
                end: timestampFromDate(new Date(startMs + bucketMs)),
                entityIds: [...set],
              }),
            )
        : [];

      return {
        activities,
        events,
        overlaps,
        page: create(PageResponseSchema, { totalEstimate: BigInt(events.length) }),
      };
    },
  });
}
