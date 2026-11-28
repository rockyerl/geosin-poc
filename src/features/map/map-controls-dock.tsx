import { timestampDate } from "@bufbuild/protobuf/wkt";
import { Download, Layers, ScanSearch, SquareDashedMousePointer, Trash2 } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { LoggedMark } from "@/components/source-list";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Entity } from "@/gen/geosint/entity/v1/entity_pb";
import { BandPreset, type SatelliteScene } from "@/gen/geosint/geo/v1/geo_pb";
import type { AoiBox } from "./map-canvas";

export interface MapControlsDockProps {
  narratives: readonly Entity[];
  selectedNarrativeId: string;
  onNarrativeChange: (id: string) => void;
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

  const activeScene = props.scenes[props.selectedSceneIndex];
  const sceneDateLabel = activeScene?.acquiredAt
    ? timestampDate(activeScene.acquiredAt).toISOString().slice(0, 10)
    : "—";

  const narrativeOptions = props.narratives.map((n) => ({
    value: n.id,
    label: n.displayName,
  }));

  return (
    <aside
      aria-label={t("map.controlsAria")}
      className="flex h-full min-h-0 flex-col gap-3 overflow-auto rounded-lg border border-border bg-card p-3 shadow-elevation-1"
    >
      {/* Active Narrative Selector */}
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

      {/* Base Satellite Controls (Spec 004 FR-002 & FR-003) */}
      <div className="grid gap-2 border-t border-border pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Layers aria-hidden="true" className="size-3.5 text-primary" />
            {t("map.satelliteSection")}
          </span>
          <input
            type="checkbox"
            aria-label={t("map.satelliteSection")}
            checked={props.showSatellite}
            onChange={(e) => props.onToggleSatellite(e.target.checked)}
          />
        </div>

        {props.scenes.length > 0 ? (
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-xs">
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
              <p className="text-xs text-subtle-foreground tabular-nums">
                {activeScene.sensor} ·{" "}
                {t("map.cloudCover", { pct: activeScene.cloudPct.toFixed(1) })}
              </p>
            ) : null}
          </div>
        ) : null}

        <fieldset aria-label={t("map.bandPresetLabel")} className="grid grid-cols-3 gap-1">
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

        <div className="grid gap-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <label htmlFor={opacityId}>{t("map.opacityLabel")}</label>
            <span className="tabular-nums">{Math.round(props.satelliteOpacity * 100)}%</span>
          </div>
          <input
            id={opacityId}
            type="range"
            min={20}
            max={100}
            value={Math.round(props.satelliteOpacity * 100)}
            onChange={(e) => props.onSatelliteOpacityChange(Number(e.target.value) / 100)}
            className="w-full accent-primary"
          />
        </div>

        <label className="flex items-center justify-between gap-2 text-xs">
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
            ? t("map.detectingProgress", { pct: Math.round((props.changeProgress ?? 0.45) * 100) })
            : t("map.detectChange")}
        </Button>

        {props.changeCount > 0 ? (
          <div className="grid gap-1 rounded-sm border border-border bg-surface-inset p-2 text-xs">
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

      {/* Analytic Layers & Confidence Toggle (Spec 004 FR-004..FR-009) */}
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

        {/* Sequential H3 Heatmap Legend (data-viz.md) */}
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

      {/* Area of Interest (AOI) Filter & Export (Spec 004 FR-007) */}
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
