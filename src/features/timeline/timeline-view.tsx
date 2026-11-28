import { timestampDate } from "@bufbuild/protobuf/wkt";
import { createClient } from "@connectrpc/connect";
import { useQuery, useTransport } from "@connectrpc/connect-query";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { DummyBadge, hasDummySource } from "@/components/dummy-badge";
import { ErrorNotice } from "@/components/error-notice";
import { Button } from "@/components/ui/button";
import { type Entity, EntityService } from "@/gen/geosint/entity/v1/entity_pb";
import { GeoService } from "@/gen/geosint/geo/v1/geo_pb";
import { TimelineService } from "@/gen/geosint/timeline/v1/timeline_pb";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";
import { usePinnedEntityIds } from "@/lib/use-pinned-entities";
import { cn } from "@/lib/utils";
import { FIXTURE_BASE_MS } from "@/mocks/fixtures/build";
import { HourOfWeekGrid } from "./hour-of-week-grid";
import type { IndonesiaTimezone } from "./timezone-grid";

type BucketChoice = 300 | 3600 | 86400;
type LaneMode = "lanes" | "stacked";

const CHART_VARS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export function TimelineView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const transport = useTransport();
  const caseId = useCaseSession((s) => s.caseId);

  const busSelectedIds = useSelectionBus((s) => s.selectedEntityIds);
  const setTimeRange = useSelectionBus((s) => s.setTimeRange);
  const activeTimeRange = useSelectionBus((s) => s.timeRange);
  const pinned = usePinnedEntityIds();

  const [allEntities, setAllEntities] = useState<Entity[]>([]);
  const [bucketSeconds, setBucketSeconds] = useState<BucketChoice>(3600);
  const [laneMode, setLaneMode] = useState<LaneMode>("lanes");
  const [timezone, setTimezone] = useState<IndonesiaTimezone>("WIB");
  const [showGeoEvents, setShowGeoEvents] = useState(true);
  const [activeBucketMs, setActiveBucketMs] = useState<number | null>(null);
  const [rhythmEntityIndex, setRhythmEntityIndex] = useState(0);

  // Brush slider hours (0..48 relative to FIXTURE_BASE_MS), debounced 100 ms onto selection bus.
  const [brushStartHour, setBrushStartHour] = useState(0);
  const [brushEndHour, setBrushEndHour] = useState(48);
  const brushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    const client = createClient(EntityService, transport);
    const load = async () => {
      const list: Entity[] = [];
      try {
        for await (const res of client.searchEntities(
          { query: "", page: { pageSize: 500 } },
          { signal: abort.signal },
        )) {
          if (cancelled) return;
          if (res.entity) list.push(res.entity);
        }
        if (!cancelled) setAllEntities(list);
      } catch {
        // Primary query error notice handles transport failures.
      }
    };
    void load();
    return () => {
      cancelled = true;
      abort.abort();
    };
  }, [transport]);

  useEffect(() => {
    return () => {
      if (brushTimerRef.current) clearTimeout(brushTimerRef.current);
    };
  }, []);

  const entityIdsKey = (busSelectedIds.length > 0 ? busSelectedIds : pinned.ids)
    .slice(0, 50)
    .join(",");
  const entityIds = useMemo(() => (entityIdsKey ? entityIdsKey.split(",") : []), [entityIdsKey]);

  const entityNames = useMemo(
    () => new Map(allEntities.map((e) => [e.id, e.displayName])),
    [allEntities],
  );

  const timelineQuery = useQuery(
    TimelineService.method.getTimeline,
    {
      entityIds,
      bucketSeconds,
      overlap: true,
    },
    { enabled: entityIds.length > 0 },
  );

  const geoEventsQuery = useQuery(GeoService.method.listEvents, {
    page: { pageSize: 50 },
  });

  const applyBrush = (startHour: number, endHour: number) => {
    const lo = Math.min(startHour, endHour);
    const hi = Math.max(startHour + 1, endHour);
    setBrushStartHour(lo);
    setBrushEndHour(hi);
    if (brushTimerRef.current) clearTimeout(brushTimerRef.current);
    brushTimerRef.current = setTimeout(() => {
      if (lo === 0 && hi === 48) {
        setTimeRange(null);
      } else {
        setTimeRange({
          afterMs: FIXTURE_BASE_MS + lo * 3_600_000,
          beforeMs: FIXTURE_BASE_MS + hi * 3_600_000,
        });
      }
    }, 80);
  };

  const resetBrush = () => {
    if (brushTimerRef.current) clearTimeout(brushTimerRef.current);
    setBrushStartHour(0);
    setBrushEndHour(48);
    setTimeRange(null);
  };

  const activities = timelineQuery.data?.activities ?? [];
  const events = timelineQuery.data?.events ?? [];
  const overlaps = timelineQuery.data?.overlaps ?? [];
  const geoEvents = geoEventsQuery.data?.events ?? [];

  const allBucketStarts = useMemo(() => {
    const set = new Set<number>();
    for (const act of activities) {
      for (const b of act.buckets) {
        if (b.start) set.add(timestampDate(b.start).getTime());
      }
    }
    return [...set].sort((a, b) => a - b);
  }, [activities]);

  const overlapStartSet = useMemo(() => {
    const set = new Set<number>();
    for (const ov of overlaps) {
      if (ov.start) set.add(timestampDate(ov.start).getTime());
    }
    return set;
  }, [overlaps]);

  const selectedBucketEvents = useMemo(() => {
    if (activeBucketMs === null) return [];
    const widthMs = bucketSeconds * 1000;
    return events.filter((ev) => {
      const ms = ev.occurredAt ? timestampDate(ev.occurredAt).getTime() : 0;
      return ms >= activeBucketMs && ms < activeBucketMs + widthMs;
    });
  }, [activeBucketMs, bucketSeconds, events]);

  const safeRhythmIdx = Math.min(rhythmEntityIndex, Math.max(0, activities.length - 1));
  const rhythmActivity = activities[safeRhythmIdx];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{t("views.timeline.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("views.timeline.description")}</p>
        </div>
        <p
          data-testid="view-probe"
          className="text-xs font-medium text-muted-foreground tabular-nums"
        >
          {t("views.timeline.probe", { count: events.length })}
        </p>
      </div>

      {timelineQuery.error ? <ErrorNotice error={timelineQuery.error} /> : null}

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-elevation-1">
        <div className="flex flex-wrap items-center gap-3">
          <fieldset aria-label={t("timeline.bucketLabel")} className="flex gap-1">
            {(
              [
                { sec: 300, label: "5m" },
                { sec: 3600, label: "1j" },
                { sec: 86400, label: "1h" },
              ] as const
            ).map((b) => (
              <button
                key={b.sec}
                type="button"
                aria-pressed={bucketSeconds === b.sec}
                onClick={() => setBucketSeconds(b.sec)}
                className={cn(
                  "h-7 rounded-sm border px-2 text-xs font-medium",
                  bucketSeconds === b.sec
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                )}
              >
                {b.label}
              </button>
            ))}
          </fieldset>

          <fieldset aria-label={t("timeline.modeLabel")} className="flex gap-1">
            {(["lanes", "stacked"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={laneMode === m}
                onClick={() => setLaneMode(m)}
                className={cn(
                  "h-7 rounded-sm border px-2.5 text-xs font-medium",
                  laneMode === m
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`timeline.modes.${m}`)}
              </button>
            ))}
          </fieldset>

          <fieldset aria-label={t("timeline.timezoneLabel")} className="flex gap-1">
            {(["UTC", "WIB", "WITA", "WIT"] as const).map((tz) => (
              <button
                key={tz}
                type="button"
                aria-pressed={timezone === tz}
                onClick={() => setTimezone(tz)}
                className={cn(
                  "h-7 rounded-sm border px-2 text-xs font-medium",
                  timezone === tz
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                )}
              >
                {tz}
              </button>
            ))}
          </fieldset>
        </div>

        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showGeoEvents}
            onChange={(e) => setShowGeoEvents(e.target.checked)}
          />
          {t("timeline.overlayEvents")}
        </label>
      </div>

      {/* Multi-Entity Activity Lanes & Overlap Highlight */}
      <section
        aria-label={t("timeline.lanesAria")}
        className="grid gap-3 rounded-lg border border-border bg-card p-3 shadow-elevation-1"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-foreground">
            {t("timeline.overlapSummary", { count: overlaps.length })}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-xs border border-highlight bg-highlight/40" />
            {t("timeline.overlapLegend")}
          </span>
        </div>

        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("views.empty")}</p>
        ) : (
          <div className="grid gap-2">
            {activities.map((act, idx) => {
              const label = entityNames.get(act.entityId) ?? act.entityId;
              const counts = new Map(
                act.buckets.map((b) => [b.start ? timestampDate(b.start).getTime() : 0, b.count]),
              );
              const maxCount = Math.max(1, ...act.buckets.map((b) => b.count));
              const barColor = CHART_VARS[idx % CHART_VARS.length];

              return (
                <div
                  key={act.entityId}
                  className="grid gap-1.5 rounded-md border border-border bg-surface-inset p-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => setRhythmEntityIndex(idx)}
                    className="truncate text-left font-condensed text-xs font-semibold text-foreground hover:underline sm:col-span-3"
                  >
                    {label}
                  </button>

                  <div className="flex h-12 items-end gap-1 sm:col-span-9">
                    {allBucketStarts.map((startMs) => {
                      const count = counts.get(startMs) ?? 0;
                      const isOverlap = overlapStartSet.has(startMs);
                      const heightPct =
                        count === 0 ? 12 : Math.max(25, Math.round((count / maxCount) * 100));
                      const isoShort = new Date(startMs).toISOString().slice(11, 16);

                      return (
                        <button
                          key={`${act.entityId}-${startMs}`}
                          type="button"
                          data-testid={isOverlap ? "overlap-bucket" : "activity-bucket"}
                          aria-label={`${label} ${isoShort} UTC: ${count}`}
                          onClick={() => setActiveBucketMs(startMs)}
                          className={cn(
                            "relative flex h-full flex-1 items-end justify-center rounded-xs px-0.5 transition-colors hover:bg-muted",
                            isOverlap && "bg-highlight/20 ring-1 ring-highlight",
                            activeBucketMs === startMs && "ring-2 ring-ring",
                          )}
                        >
                          <span
                            style={{
                              height: `${heightPct}%`,
                              backgroundColor: count > 0 ? barColor : "var(--border)",
                            }}
                            className="w-full rounded-xs"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Overlaid Ground Events Markers */}
        {showGeoEvents && geoEvents.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs">
            <span className="font-medium text-muted-foreground">
              {t("timeline.eventsRowLabel")}:
            </span>
            {geoEvents.map((ev) => (
              <span
                key={ev.eventId}
                className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface-inset px-2 py-0.5 text-foreground"
              >
                <span
                  className="size-2 rounded-full"
                  style={{ background: "var(--entity-event)" }}
                />
                <span className="truncate">{ev.title}</span>
              </span>
            ))}
          </div>
        ) : null}

        {/* Time-Range Brush Synced to Selection Bus (< 300 ms) */}
        <div className="grid gap-2 border-t border-border pt-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-foreground">{t("timeline.brushLabel")}</span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => applyBrush(30, 38)}>
                {t("timeline.focusSurge")}
              </Button>
              {activeTimeRange ? (
                <Button variant="ghost" size="sm" onClick={resetBrush}>
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  {t("timeline.resetBrush")}
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-muted-foreground">
              <span>{t("timeline.brushStart")}</span>
              <input
                type="range"
                min={0}
                max={47}
                value={brushStartHour}
                aria-label={t("timeline.brushStart")}
                onChange={(e) => applyBrush(Number(e.target.value), brushEndHour)}
                className="flex-1 accent-highlight"
              />
              <span className="font-mono tabular-nums">+{brushStartHour}j</span>
            </label>
            <label className="flex items-center gap-2 text-muted-foreground">
              <span>{t("timeline.brushEnd")}</span>
              <input
                type="range"
                min={1}
                max={48}
                value={brushEndHour}
                aria-label={t("timeline.brushEnd")}
                onChange={(e) => applyBrush(brushStartHour, Number(e.target.value))}
                className="flex-1 accent-highlight"
              />
              <span className="font-mono tabular-nums">+{brushEndHour}j</span>
            </label>
          </div>
        </div>
      </section>

      {/* Bucket Drill-Down List (Spec 005 FR-006 / TC-004) */}
      {activeBucketMs !== null ? (
        <section
          aria-label={t("timeline.bucketEventsAria")}
          className="grid gap-2 rounded-lg border border-border bg-card p-3 shadow-elevation-1"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t("timeline.bucketEventsTitle")} ({selectedBucketEvents.length})
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setActiveBucketMs(null)}>
              {t("common.cancel")}
            </Button>
          </div>
          {selectedBucketEvents.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("timeline.bucketEventsEmpty")}</p>
          ) : (
            <ul className="grid gap-1.5">
              {selectedBucketEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface-inset px-2.5 py-2 text-xs"
                >
                  <div className="grid gap-0.5">
                    <span className="font-medium text-foreground">{ev.summary}</span>
                    <span className="font-mono text-subtle-foreground">{ev.entityId}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasDummySource(ev.sources) ? <DummyBadge /> : null}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (caseId) void navigate(`/cases/${caseId}/entity/${ev.entityId}`);
                      }}
                    >
                      {t("timeline.openEntity")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {/* 7 × 24 Hour-of-Week Heat Grid (Spec 005 FR-002 / TC-002) */}
      {rhythmActivity ? (
        <HourOfWeekGrid
          utcHistogram={rhythmActivity.hourOfWeekHistogram}
          timezone={timezone}
          entityLabel={entityNames.get(rhythmActivity.entityId) ?? rhythmActivity.entityId}
        />
      ) : null}
    </div>
  );
}
