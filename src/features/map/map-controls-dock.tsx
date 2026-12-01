import { timestampDate } from "@bufbuild/protobuf/wkt";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  Layers,
  ScanSearch,
  SquareDashedMousePointer,
  Trash2,
} from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoggedMark } from "@/components/source-list";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Entity } from "@/gen/geosint/entity/v1/entity_pb";
import { BandPreset, type SatelliteScene } from "@/gen/geosint/geo/v1/geo_pb";
import {
  ALL_SUB_LAYERS,
  type ImagerySensorMode,
  LAYER_GROUPS,
  type LayerGroupId,
  OBSERVER_POSTS,
  type SubLayerId,
  type VehicleMobilityMode,
} from "@/lib/tactical-layers";
import { cn } from "@/lib/utils";
import type { AoiBox } from "./map-canvas";

export interface MapControlsDockProps {
  narratives: readonly Entity[];
  selectedNarrativeId: string;
  onNarrativeChange: (id: string) => void;
  activeSubLayers: ReadonlySet<SubLayerId>;
  onToggleSubLayer: (id: SubLayerId, checked: boolean) => void;
  onSetAllSubLayers: (ids: readonly SubLayerId[]) => void;
  sensorMode: ImagerySensorMode;
  onSensorModeChange: (mode: ImagerySensorMode) => void;
  scenes: readonly SatelliteScene[];
  selectedSceneIndex: number;
  onSceneIndexChange: (index: number) => void;
  bandPreset: BandPreset;
  onBandPresetChange: (preset: BandPreset) => void;
  satelliteOpacity: number;
  onSatelliteOpacityChange: (opacity: number) => void;
  showSatellite: boolean;
  onToggleSatellite: (next: boolean) => void;
  compareMode: boolean;
  onToggleCompare: (next: boolean) => void;
  detectingChange: boolean;
  changeProgress: number | null;
  changeCount: number;
  onRunDetectChange: () => void;
  observerId: string;
  onObserverChange: (id: string) => void;
  viewshedRangeKm: number;
  onViewshedRangeChange: (km: number) => void;
  mobilityMode: VehicleMobilityMode;
  onMobilityModeChange: (mode: VehicleMobilityMode) => void;
  showHeatmap: boolean;
  onToggleHeatmap: (next: boolean) => void;
  heatmapTotal: number;
  showClusters: boolean;
  onToggleClusters: (next: boolean) => void;
  showEvents: boolean;
  onToggleEvents: (next: boolean) => void;
  includeLowConfidence: boolean;
  onToggleLowConfidence: (next: boolean) => void;
  drawingAoi: boolean;
  aoi: AoiBox | null;
  onToggleDrawAoi: () => void;
  onApplyCorridorAoiPreset: () => void;
  onClearAoi: () => void;
  onExportAoi: () => void;
}

export function MapControlsDock(props: MapControlsDockProps) {
  const { t } = useTranslation();
  const narSelectId = useId();
  const sceneSliderId = useId();
  const opacityId = useId();
  const obsSelectId = useId();
  const losRangeId = useId();

  const [expandedGroups, setExpandedGroups] = useState<ReadonlySet<LayerGroupId>>(
    () => new Set<LayerGroupId>(["L1", "L2", "L5"]),
  );

  const toggleGroupExpand = (id: LayerGroupId) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const activeScene = props.scenes[props.selectedSceneIndex];
  const sceneDateLabel = activeScene?.acquiredAt
    ? timestampDate(activeScene.acquiredAt).toISOString().slice(0, 10)
    : "—";

  const narrativeOptions = props.narratives.map((n) => ({
    value: n.id,
    label: n.displayName,
  }));

  const observerOptions = OBSERVER_POSTS.map((op) => ({
    value: op.id,
    label: `${op.code} · ${t(op.nameKey)} (${op.groundElevM}m)`,
  }));

  return (
    <aside
      aria-label={t("map.controlsAria")}
      className="flex h-full min-h-0 flex-col gap-3 overflow-auto rounded-lg border border-border bg-card p-3 shadow-elevation-1"
    >
      {/* Active Operational Sector Selector */}
      <div className="grid gap-1.5">
        <label htmlFor={narSelectId} className="text-xs font-semibold text-muted-foreground">
          {t("map.narrativeLabel")}
        </label>
        {narrativeOptions.length > 0 ? (
          <Select
            id={narSelectId}
            value={props.selectedNarrativeId}
            options={narrativeOptions}
            onValueChange={props.onNarrativeChange}
            className="w-full"
          />
        ) : null}
      </div>

      {/* Quick 7-Layer Catalog Header & Presets */}
      <div className="grid gap-1.5 border-t border-border pt-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-semibold text-foreground">
            <Layers aria-hidden="true" className="size-3.5 text-primary" />
            {t("map.layersCatalogTitle")}
          </span>
          <span
            data-testid="active-sublayer-count"
            className="rounded-xs border border-border bg-surface-inset px-1.5 py-0.5 font-mono text-subtle-foreground tabular-nums"
          >
            {props.activeSubLayers.size}/{ALL_SUB_LAYERS.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => props.onSetAllSubLayers(ALL_SUB_LAYERS)}
            className="h-6 rounded-sm border border-border bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {t("map.presetAllLayers")}
          </button>
          <button
            type="button"
            onClick={() =>
              props.onSetAllSubLayers(["1b", "1d", "2b", "3a", "5a", "5b", "5c", "6b"])
            }
            className="h-6 rounded-sm border border-border bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {t("map.presetTacticalSigint")}
          </button>
          <button
            type="button"
            onClick={() =>
              props.onSetAllSubLayers(["1a", "2a", "2b", "2c", "3b", "3c", "7a", "7b"])
            }
            className="h-6 rounded-sm border border-border bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {t("map.presetTerrainMetoc")}
          </button>
        </div>
      </div>

      {/* Seven GEOSINT Layer Groups (L1..L7, Sub-layers 1a..7b) */}
      <div className="grid gap-2">
        {LAYER_GROUPS.map((group) => {
          const isOpen = expandedGroups.has(group.id);
          const enabledCount = group.subLayers.filter((s) => props.activeSubLayers.has(s)).length;

          return (
            <div
              key={group.id}
              data-testid={`layer-group-${group.id}`}
              className="rounded-md border border-border bg-surface-inset"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleGroupExpand(group.id)}
                className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs font-semibold text-foreground hover:bg-muted"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {isOpen ? (
                    <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                  ) : (
                    <ChevronRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground"
                    />
                  )}
                  <span className="truncate">{t(`map.groups.${group.id}`)}</span>
                </span>
                <span className="shrink-0 font-mono text-subtle-foreground tabular-nums">
                  {enabledCount}/{group.subLayers.length}
                </span>
              </button>

              {isOpen ? (
                <div className="grid gap-2 border-t border-border bg-card p-2.5 text-xs">
                  {group.subLayers.map((subId) => (
                    <label
                      key={subId}
                      className="flex items-center justify-between gap-2 text-foreground"
                    >
                      <span className="min-w-0 truncate">{t(`map.sublayers.${subId}`)}</span>
                      <input
                        type="checkbox"
                        checked={props.activeSubLayers.has(subId)}
                        onChange={(e) => props.onToggleSubLayer(subId, e.target.checked)}
                      />
                    </label>
                  ))}

                  {/* Extra Interactive Controls inside L1: Sensor Mode, Spectral, Swipe, Change AI */}
                  {group.id === "L1" ? (
                    <div className="grid gap-2 border-t border-border pt-2">
                      <label className="flex items-center justify-between gap-2 font-medium">
                        <span>{t("map.satelliteSection")}</span>
                        <input
                          type="checkbox"
                          aria-label={t("map.satelliteSection")}
                          checked={props.showSatellite}
                          onChange={(e) => props.onToggleSatellite(e.target.checked)}
                        />
                      </label>

                      <fieldset
                        aria-label={t("map.sensorModeAria")}
                        className="grid grid-cols-2 gap-1"
                      >
                        {(
                          [
                            { mode: "optical", labelKey: "map.sensors.optical" },
                            { mode: "sar", labelKey: "map.sensors.sar" },
                            { mode: "uav", labelKey: "map.sensors.uav" },
                            { mode: "thermal", labelKey: "map.sensors.thermal" },
                          ] as const
                        ).map((item) => {
                          const active = props.sensorMode === item.mode;
                          return (
                            <button
                              key={item.mode}
                              type="button"
                              aria-pressed={active}
                              onClick={() => props.onSensorModeChange(item.mode)}
                              className={cn(
                                "h-7 rounded-sm border px-1.5 text-xs font-medium",
                                active
                                  ? "border-primary bg-accent text-accent-foreground"
                                  : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {t(item.labelKey)}
                            </button>
                          );
                        })}
                      </fieldset>

                      {props.scenes.length > 0 ? (
                        <div className="grid gap-1">
                          <div className="flex items-center justify-between">
                            <label htmlFor={sceneSliderId} className="text-muted-foreground">
                              {t("map.sceneDate")}
                            </label>
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {sceneDateLabel}
                            </span>
                          </div>
                          <input
                            id={sceneSliderId}
                            type="range"
                            min={0}
                            max={Math.max(0, props.scenes.length - 1)}
                            value={props.selectedSceneIndex}
                            onChange={(e) => props.onSceneIndexChange(Number(e.target.value))}
                            className="w-full accent-primary"
                          />
                          {activeScene ? (
                            <p className="text-subtle-foreground tabular-nums">
                              {activeScene.sensor} ·{" "}
                              {t("map.cloudCover", { pct: activeScene.cloudPct.toFixed(1) })}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {props.sensorMode === "optical" ? (
                        <fieldset
                          aria-label={t("map.bandPresetLabel")}
                          className="grid grid-cols-3 gap-1"
                        >
                          {(
                            [
                              { preset: BandPreset.TRUE_COLOR, label: "True Color" },
                              { preset: BandPreset.NDVI, label: "NDVI" },
                              { preset: BandPreset.NDBI, label: "NDBI" },
                            ] as const
                          ).map((item) => {
                            const active = props.bandPreset === item.preset;
                            return (
                              <button
                                key={item.preset}
                                type="button"
                                aria-pressed={active}
                                onClick={() => props.onBandPresetChange(item.preset)}
                                className={
                                  active
                                    ? "h-7 rounded-sm border border-primary bg-accent px-1.5 text-xs font-medium text-accent-foreground"
                                    : "h-7 rounded-sm border border-border bg-surface-inset px-1.5 text-xs text-muted-foreground hover:text-foreground"
                                }
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </fieldset>
                      ) : null}

                      <div className="grid gap-1">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <label htmlFor={opacityId}>{t("map.opacityLabel")}</label>
                          <span className="tabular-nums">
                            {Math.round(props.satelliteOpacity * 100)}%
                          </span>
                        </div>
                        <input
                          id={opacityId}
                          type="range"
                          min={20}
                          max={100}
                          value={Math.round(props.satelliteOpacity * 100)}
                          onChange={(e) =>
                            props.onSatelliteOpacityChange(Number(e.target.value) / 100)
                          }
                          className="w-full accent-primary"
                        />
                      </div>

                      <label className="flex items-center justify-between gap-2">
                        <span>{t("map.compareToggle")}</span>
                        <input
                          type="checkbox"
                          checked={props.compareMode}
                          onChange={(e) => props.onToggleCompare(e.target.checked)}
                        />
                      </label>

                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={props.detectingChange}
                        onClick={props.onRunDetectChange}
                      >
                        <ScanSearch aria-hidden="true" className="size-3.5" />
                        {props.detectingChange
                          ? t("map.detectingProgress", {
                              pct: Math.round((props.changeProgress ?? 0.45) * 100),
                            })
                          : t("map.detectChange")}
                      </Button>

                      {props.changeCount > 0 ? (
                        <div className="grid gap-1 rounded-sm border border-border bg-surface-inset p-2">
                          <p className="font-medium text-foreground">
                            {t("map.changeSummary", { count: props.changeCount })}
                          </p>
                          <div className="flex flex-wrap gap-2 text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="size-2.5 rounded-xs"
                                style={{ background: "var(--change-vegetation-loss)" }}
                              />
                              {t("map.changeTypes.vegetationLoss")}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="size-2.5 rounded-xs"
                                style={{ background: "var(--change-built-up-gain)" }}
                              />
                              {t("map.changeTypes.builtUpGain")}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="size-2.5 rounded-xs"
                                style={{ background: "var(--change-water)" }}
                              />
                              {t("map.changeTypes.water")}
                            </span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Extra Interactive Controls inside L2: Viewshed/LOS & Cross-Country Mobility */}
                  {group.id === "L2" ? (
                    <div className="grid gap-2 border-t border-border pt-2">
                      <div className="grid gap-1">
                        <label
                          htmlFor={obsSelectId}
                          className="flex items-center gap-1 font-medium text-muted-foreground"
                        >
                          <Eye aria-hidden="true" className="size-3 text-primary" />
                          {t("map.terrain.observerLabel")}
                        </label>
                        <Select
                          id={obsSelectId}
                          value={props.observerId}
                          options={observerOptions}
                          onValueChange={props.onObserverChange}
                          className="w-full"
                        />
                      </div>

                      <div className="grid gap-1">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <label htmlFor={losRangeId}>{t("map.terrain.viewshedRange")}</label>
                          <span className="font-mono text-foreground tabular-nums">
                            {props.viewshedRangeKm} km
                          </span>
                        </div>
                        <input
                          id={losRangeId}
                          type="range"
                          min={3}
                          max={12}
                          step={1}
                          value={props.viewshedRangeKm}
                          onChange={(e) => props.onViewshedRangeChange(Number(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>

                      <fieldset
                        aria-label={t("map.ccm.modeLabel")}
                        className="grid grid-cols-3 gap-1"
                      >
                        {(
                          [
                            { mode: "tracked", labelKey: "map.ccm.tracked" },
                            { mode: "wheeled4x4", labelKey: "map.ccm.wheeled4x4" },
                            { mode: "foot", labelKey: "map.ccm.foot" },
                          ] as const
                        ).map((m) => {
                          const active = props.mobilityMode === m.mode;
                          return (
                            <button
                              key={m.mode}
                              type="button"
                              aria-pressed={active}
                              onClick={() => props.onMobilityModeChange(m.mode)}
                              className={cn(
                                "h-6 rounded-sm border px-1 text-xs font-medium",
                                active
                                  ? "border-primary bg-accent text-accent-foreground"
                                  : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {t(m.labelKey)}
                            </button>
                          );
                        })}
                      </fieldset>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Tactical Correlation & H3 Density Controls */}
      <div className="grid gap-2 border-t border-border pt-2.5 text-xs">
        <p className="font-semibold text-foreground">{t("map.analyticLayers")}</p>
        <label className="flex items-center justify-between gap-2">
          <span>{t("map.heatmapToggle")}</span>
          <input
            type="checkbox"
            checked={props.showHeatmap}
            onChange={(e) => props.onToggleHeatmap(e.target.checked)}
          />
        </label>
        <label className="flex items-center justify-between gap-2">
          <span>{t("map.clustersToggle")}</span>
          <input
            type="checkbox"
            checked={props.showClusters}
            onChange={(e) => props.onToggleClusters(e.target.checked)}
          />
        </label>
        <label className="flex items-center justify-between gap-2">
          <span>{t("map.eventsToggle")}</span>
          <input
            type="checkbox"
            checked={props.showEvents}
            onChange={(e) => props.onToggleEvents(e.target.checked)}
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-muted-foreground">
          <span>{t("map.lowConfidenceToggle")}</span>
          <input
            type="checkbox"
            checked={props.includeLowConfidence}
            onChange={(e) => props.onToggleLowConfidence(e.target.checked)}
          />
        </label>

        {/* Sequential H3 Heatmap Legend */}
        <div
          data-testid="heatmap-legend"
          className="grid gap-1 rounded-sm border border-border bg-surface-inset p-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">{t("map.legendTitle")}</span>
            <span className="text-muted-foreground tabular-nums">
              {t("map.legendTotal", { count: props.heatmapTotal })}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-0.5 pt-0.5">
            {["--heat-1", "--heat-2", "--heat-3", "--heat-4", "--heat-5", "--heat-6"].map(
              (token) => (
                <span
                  key={token}
                  className="h-2 rounded-xs"
                  style={{ background: `var(${token})` }}
                />
              ),
            )}
          </div>
          <div className="flex justify-between text-subtle-foreground">
            <span>{t("map.legendLow")}</span>
            <span>{t("map.legendHigh")}</span>
          </div>
        </div>
      </div>

      {/* Area of Interest (AOI) Filter & Tasking Export */}
      <div className="grid gap-2 border-t border-border pt-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">{t("map.aoiSection")}</span>
          <LoggedMark />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={props.drawingAoi ? "primary" : "secondary"}
            size="sm"
            onClick={props.onToggleDrawAoi}
          >
            <SquareDashedMousePointer aria-hidden="true" className="size-3.5" />
            {props.drawingAoi ? t("map.aoiDrawing") : t("map.aoiDraw")}
          </Button>
          {!props.aoi ? (
            <Button variant="secondary" size="sm" onClick={props.onApplyCorridorAoiPreset}>
              {t("map.aoiFocusBerth")}
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={props.onExportAoi}>
                <Download aria-hidden="true" className="size-3.5" />
                {t("map.aoiExport")}
              </Button>
              <Button variant="ghost" size="sm" onClick={props.onClearAoi}>
                <Trash2 aria-hidden="true" className="size-3.5" />
                {t("map.aoiClear")}
              </Button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
