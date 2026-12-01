import { CalendarRange, Compass, ExternalLink, Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { DummyBadge } from "@/components/dummy-badge";
import { IndicatorLabel } from "@/components/indicator-label";
import { Button } from "@/components/ui/button";
import type { ActivityCluster, EventCorrelation, GeoEvent } from "@/gen/geosint/geo/v1/geo_pb";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";
import {
  computeSpotElevationMeters,
  type MetocWindowSlot,
  type MobilityZoneSummary,
  type OperationalReadiness,
  type ViewshedAnalysis,
} from "@/lib/tactical-layers";
import { cn } from "@/lib/utils";
import type { TacticalPointFeature } from "@/mocks/fixtures/tactical-data";

function formatLag(lagSeconds: bigint): string {
  const sec = Number(lagSeconds);
  const sign = sec >= 0 ? "+" : "-";
  const hours = Math.round(Math.abs(sec) / 3600);
  return `${sign}${hours}h`;
}

function readinessBadgeClass(status: OperationalReadiness): string {
  if (status === "GO") {
    return "border-success bg-success-muted text-foreground";
  }
  if (status === "MARGINAL") {
    return "border-warning bg-warning-muted text-foreground";
  }
  return "border-destructive bg-destructive text-destructive-foreground";
}

export interface MapCorrelationPanelProps {
  correlations: readonly EventCorrelation[];
  eventsById: ReadonlyMap<string, GeoEvent>;
  highlightedEventId: string | null;
  onHighlightEvent: (eventId: string) => void;
  selectedCluster: ActivityCluster | null;
  entityNamesById: ReadonlyMap<string, string>;
  selectedFeature: TacticalPointFeature | null;
  viewshed: ViewshedAnalysis;
  mobilitySummaries: readonly MobilityZoneSummary[];
  currentMetoc: MetocWindowSlot;
}

export function MapCorrelationPanel({
  correlations,
  eventsById,
  highlightedEventId,
  onHighlightEvent,
  selectedCluster,
  entityNamesById,
  selectedFeature,
  viewshed,
  mobilitySummaries,
  currentMetoc,
}: MapCorrelationPanelProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const caseId = useCaseSession((s) => s.caseId);
  const selectEntities = useSelectionBus((s) => s.selectEntities);
  const [tab, setTab] = useState<"intel" | "metoc">("intel");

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
      {/* Right Dock Mode Switcher */}
      <div
        role="tablist"
        aria-label={t("map.inspectorTabsAria")}
        className="grid grid-cols-2 gap-1 rounded-sm bg-surface-inset p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "intel"}
          onClick={() => setTab("intel")}
          className={cn(
            "rounded-xs px-2 py-1 text-xs font-medium transition-colors",
            tab === "intel"
              ? "bg-card text-foreground shadow-elevation-1"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t("map.tabIntel")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "metoc"}
          onClick={() => setTab("metoc")}
          className={cn(
            "rounded-xs px-2 py-1 text-xs font-medium transition-colors",
            tab === "metoc"
              ? "bg-card text-foreground shadow-elevation-1"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t("map.tabTerrainMetoc")}
        </button>
      </div>

      {tab === "intel" ? (
        <>
          {/* Selected Tactical Map Object Inspector */}
          {selectedFeature ? (
            <div
              data-testid="tactical-feature-inspector"
              className="grid gap-2 rounded-md border border-highlight bg-surface-inset p-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="grid gap-0.5">
                  <span className="font-mono text-subtle-foreground">
                    {selectedFeature.code} · {t(`map.sublayers.${selectedFeature.subLayer}`)}
                  </span>
                  <strong className="font-semibold text-foreground">{selectedFeature.label}</strong>
                </div>
                <DummyBadge />
              </div>

              <p className="font-mono text-muted-foreground tabular-nums">
                {selectedFeature.lat.toFixed(4)}°N, {selectedFeature.lon.toFixed(4)}°E · DEM{" "}
                {computeSpotElevationMeters(selectedFeature.lat, selectedFeature.lon)}m
              </p>

              <dl className="grid gap-1 border-t border-border pt-1.5">
                {Object.entries(selectedFeature.meta).map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-2">
                    <dt className="font-mono text-subtle-foreground">{k}</dt>
                    <dd className="text-right font-medium text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>

              {selectedFeature.entityId ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (caseId && selectedFeature.entityId) {
                      selectEntities([selectedFeature.entityId]);
                      void navigate(`/cases/${caseId}/entity/${selectedFeature.entityId}`);
                    }
                  }}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  {t("timeline.openEntity")}
                </Button>
              ) : null}
            </div>
          ) : null}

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
                <span className="font-semibold text-foreground">
                  {t("map.selectedClusterTitle")}
                </span>
                <IndicatorLabel />
              </div>
              <code className="font-mono text-subtle-foreground">{selectedCluster.clusterId}</code>
              <ul className="grid gap-1 rounded-sm border border-border bg-surface-inset p-2">
                {selectedCluster.memberEntityIds.map((memberId) => (
                  <li
                    key={memberId}
                    className="truncate font-condensed font-medium text-foreground"
                  >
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
        </>
      ) : (
        <div data-testid="terrain-metoc-panel" className="grid gap-3 text-xs">
          {/* Layer 2b: Viewshed / LOS Analysis Readout */}
          <section className="grid gap-1.5 rounded-md border border-border bg-surface-inset p-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <Compass aria-hidden="true" className="size-3.5 text-primary" />
                {t("map.terrain.losTitle")}
              </span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {viewshed.coveragePct}% LOS
              </span>
            </div>
            <p className="text-muted-foreground tabular-nums">
              {viewshed.observer.code} ({viewshed.observer.groundElevM}m +{" "}
              {viewshed.observerHeightM}m) · R={viewshed.rangeKm} km
            </p>
          </section>

          {/* Layer 2c: Cross-Country Mobility (CCM) Matrix */}
          <section className="grid gap-1.5 rounded-md border border-border bg-surface-inset p-2.5">
            <span className="font-semibold text-foreground">{t("map.ccm.panelTitle")}</span>
            <div className="grid gap-1.5">
              {mobilitySummaries.map((m) => (
                <div
                  key={m.zoneId}
                  className="flex items-center justify-between gap-2 rounded-xs border border-border bg-card px-2 py-1"
                >
                  <div className="grid min-w-0">
                    <span className="truncate font-medium text-foreground">{t(m.nameKey)}</span>
                    <span className="truncate text-subtle-foreground">
                      {t(m.soilKey)} · {m.slopeDeg}°
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono tabular-nums">
                    <span className="text-muted-foreground">{m.speedKmh} km/h</span>
                    <span className="rounded-xs border border-border bg-surface-inset px-1 py-0.5 font-semibold text-foreground">
                      {m.rating}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Layer 7a & 7b: METOC Tactical Weather & Amphibious Landing Readiness */}
          <section className="grid gap-2 rounded-md border border-border bg-surface-inset p-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground">{t("map.metoc.panelTitle")}</span>
              <DummyBadge />
            </div>

            <div className="grid grid-cols-2 gap-1.5 tabular-nums">
              <div className="rounded-xs border border-border bg-card p-1.5">
                <span className="block text-subtle-foreground">{t("map.metoc.wind")}</span>
                <strong className="font-mono text-foreground">
                  {currentMetoc.windDirDeg}° / {currentMetoc.windKt} kt
                </strong>
              </div>
              <div className="rounded-xs border border-border bg-card p-1.5">
                <span className="block text-subtle-foreground">{t("map.metoc.visibility")}</span>
                <strong className="font-mono text-foreground">
                  {currentMetoc.visibilityKm} km · {currentMetoc.cloudPct}%
                </strong>
              </div>
              <div className="rounded-xs border border-border bg-card p-1.5">
                <span className="block text-subtle-foreground">{t("map.metoc.tideWave")}</span>
                <strong className="font-mono text-foreground">
                  +{currentMetoc.tideMeters}m · Hs {currentMetoc.waveHsMeters}m
                </strong>
              </div>
              <div className="rounded-xs border border-border bg-card p-1.5">
                <span className="block text-subtle-foreground">{t("map.metoc.tempRain")}</span>
                <strong className="font-mono text-foreground">
                  {currentMetoc.tempC}°C · {currentMetoc.rainMmHr} mm/h
                </strong>
              </div>
            </div>

            <div className="grid gap-1 pt-0.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("map.metoc.uavStatus")}</span>
                <span
                  className={cn(
                    "rounded-xs border px-1.5 py-0.5 font-mono font-semibold",
                    readinessBadgeClass(currentMetoc.uavReadiness),
                  )}
                >
                  {currentMetoc.uavReadiness}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t("map.metoc.landingStatus")}</span>
                <span
                  className={cn(
                    "rounded-xs border px-1.5 py-0.5 font-mono font-semibold",
                    readinessBadgeClass(currentMetoc.landingReadiness),
                  )}
                >
                  {currentMetoc.landingReadiness}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
