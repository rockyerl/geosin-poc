import { CalendarRange, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { DummyBadge } from "@/components/dummy-badge";
import { IndicatorLabel } from "@/components/indicator-label";
import { Button } from "@/components/ui/button";
import type { ActivityCluster, EventCorrelation, GeoEvent } from "@/gen/geosint/geo/v1/geo_pb";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";
import { cn } from "@/lib/utils";

function formatLag(lagSeconds: bigint): string {
  const sec = Number(lagSeconds);
  const sign = sec >= 0 ? "+" : "-";
  const hours = Math.round(Math.abs(sec) / 3600);
  return `${sign}${hours}j`;
}

export interface MapCorrelationPanelProps {
  correlations: readonly EventCorrelation[];
  eventsById: ReadonlyMap<string, GeoEvent>;
  highlightedEventId: string | null;
  onHighlightEvent: (eventId: string) => void;
  selectedCluster: ActivityCluster | null;
  entityNamesById: ReadonlyMap<string, string>;
}

export function MapCorrelationPanel({
  correlations,
  eventsById,
  highlightedEventId,
  onHighlightEvent,
  selectedCluster,
  entityNamesById,
}: MapCorrelationPanelProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const caseId = useCaseSession((s) => s.caseId);
  const selectEntities = useSelectionBus((s) => s.selectEntities);

  const openClusterInGraph = (cluster: ActivityCluster) => {
    selectEntities(cluster.memberEntityIds);
    if (caseId) void navigate(`/cases/${caseId}/graph`);
  };

  const openClusterInTimeline = (cluster: ActivityCluster) => {
    selectEntities(cluster.memberEntityIds);
    if (caseId) void navigate(`/cases/${caseId}/timeline`);
  };

  return (
    <aside
      aria-label={t("map.correlationAria")}
      className="flex h-full min-h-0 flex-col gap-3 overflow-auto rounded-lg border border-border bg-card p-3 shadow-elevation-1"
    >
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">{t("map.correlationTitle")}</h3>
          <DummyBadge />
        </div>
        <p className="text-xs text-muted-foreground">{t("map.correlationSubtitle")}</p>
      </div>

      {correlations.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("map.correlationEmpty")}</p>
      ) : (
        <ol className="grid gap-2">
          {correlations.map((corr, index) => {
            const ev = eventsById.get(corr.eventId);
            const title = ev?.title ?? corr.eventId;
            const active = corr.eventId === highlightedEventId;
            const strengthPct = Math.round(corr.strength * 100);

            return (
              <li key={corr.eventId}>
                <button
                  type="button"
                  onClick={() => onHighlightEvent(corr.eventId)}
                  className={cn(
                    "grid w-full gap-1.5 rounded-md border p-2.5 text-left text-xs transition-colors",
                    active
                      ? "border-highlight bg-accent text-accent-foreground"
                      : "border-border bg-surface-inset hover:bg-muted",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      #{index + 1} · {title}
                    </span>
                    <ConfidenceBadge confidence={corr.confidence} compact />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-muted-foreground tabular-nums">
                    <span>
                      {t("map.lagLabel")}:{" "}
                      <strong className="text-foreground">{formatLag(corr.lagSeconds)}</strong>
                    </span>
                    <span>
                      {t("map.strengthLabel")}:{" "}
                      <strong className="text-foreground">{strengthPct}%</strong>
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {selectedCluster ? (
        <div className="grid gap-2 border-t border-border pt-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-semibold text-foreground">{t("map.selectedClusterTitle")}</span>
            <IndicatorLabel />
          </div>
          <code className="font-mono text-subtle-foreground">{selectedCluster.clusterId}</code>
          <ul className="grid gap-1 rounded-sm border border-border bg-surface-inset p-2">
            {selectedCluster.memberEntityIds.map((memberId) => (
              <li key={memberId} className="truncate font-condensed font-medium text-foreground">
                {entityNamesById.get(memberId) ?? memberId}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openClusterInGraph(selectedCluster)}
            >
              <Share2 aria-hidden="true" className="size-3.5" />
              {t("entity.actions.openInGraph")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openClusterInTimeline(selectedCluster)}
            >
              <CalendarRange aria-hidden="true" className="size-3.5" />
              {t("entity.actions.showTimeline")}
            </Button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
