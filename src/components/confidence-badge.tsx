import { useId } from "react";
import { useTranslation } from "react-i18next";
import { type Confidence, ConfidenceMethod, SignalKind } from "@/gen/geosint/common/v1/common_pb";
import { cn } from "@/lib/utils";

export type ConfidenceBand = "high" | "medium" | "low";

export function getConfidenceBand(score: number): ConfidenceBand {
  if (score >= 0.8) return "high";
  if (score >= 0.5) return "medium";
  return "low";
}

function methodKey(method: ConfidenceMethod) {
  switch (method) {
    case ConfidenceMethod.RULE:
      return "rule" as const;
    case ConfidenceMethod.STATISTICAL:
      return "statistical" as const;
    case ConfidenceMethod.ML_MODEL:
      return "mlModel" as const;
    case ConfidenceMethod.ANALYST:
      return "analyst" as const;
    default:
      return "unspecified" as const;
  }
}

function signalKey(kind: SignalKind) {
  switch (kind) {
    case SignalKind.EXACT_IDENTIFIER:
      return "exactIdentifier" as const;
    case SignalKind.USERNAME_REUSE:
      return "usernameReuse" as const;
    case SignalKind.DEVICE_EXIF:
      return "deviceExif" as const;
    case SignalKind.TIMEZONE:
      return "timezone" as const;
    case SignalKind.PLACE_MENTION:
      return "placeMention" as const;
    case SignalKind.EXIF_GPS:
      return "exifGps" as const;
    case SignalKind.NETWORK:
      return "network" as const;
    case SignalKind.STYLOMETRY:
      return "stylometry" as const;
    case SignalKind.FACE:
      return "face" as const;
    case SignalKind.RECORD_MATCH:
      return "recordMatch" as const;
    case SignalKind.CO_ACTIVITY:
      return "coActivity" as const;
    case SignalKind.NARRATIVE_OVERLAP:
      return "narrativeOverlap" as const;
    case SignalKind.TEMPORAL_SYNC:
      return "temporalSync" as const;
    default:
      return "unspecified" as const;
  }
}

// Score + visual band + signals popover (geosint-ui/references/data-viz.md).
export function ConfidenceBadge({
  confidence,
  compact = false,
}: {
  confidence?: Confidence;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const popoverId = useId();
  const score = Math.max(0, Math.min(1, confidence?.score ?? 0));
  const pct = Math.round(score * 100);
  const band = getConfidenceBand(score);
  const mKey = methodKey(confidence?.method ?? ConfidenceMethod.UNSPECIFIED);

  const badgeTone =
    band === "high"
      ? "border-confidence-high bg-accent text-accent-foreground"
      : band === "medium"
        ? "border-confidence-medium bg-card text-foreground"
        : "border-dashed border-confidence-low bg-surface-inset text-muted-foreground";

  const barTone =
    band === "high"
      ? "bg-confidence-high"
      : band === "medium"
        ? "bg-confidence-medium"
        : "bg-confidence-low";

  if (compact) {
    return (
      <span
        title={`${t("entity.confidence.label")}: ${pct}% (${t(`entity.confidence.methods.${mKey}`)})`}
        className={cn(
          "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-sm border px-1.5 text-xs font-medium tabular-nums",
          badgeTone,
        )}
      >
        <span>{pct}%</span>
        {band === "low" ? <span>({t("entity.confidence.bands.low")})</span> : null}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={popoverId}
        aria-label={`${t("entity.confidence.label")}: ${pct}%`}
        className={cn(
          "inline-flex h-6 shrink-0 items-center gap-2 rounded-sm border px-2 text-xs font-medium tabular-nums hover:border-muted-foreground",
          badgeTone,
        )}
      >
        <span className="inline-flex h-1.5 w-8 overflow-hidden rounded-xs bg-muted">
          <span className={cn("h-full", barTone)} style={{ width: `${pct}%` }} />
        </span>
        <span>{pct}%</span>
        {band === "low" ? <span>· {t("entity.confidence.bands.low")}</span> : null}
      </button>

      <div
        id={popoverId}
        popover="auto"
        className="m-auto w-80 rounded-lg border border-border bg-popover p-gutter text-popover-foreground shadow-elevation-3"
      >
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-semibold">{t("entity.confidence.label")}</p>
            <span className="text-sm font-semibold tabular-nums">{pct}%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("entity.confidence.methodLabel")}: {t(`entity.confidence.methods.${mKey}`)}
            {confidence?.modelVersion ? ` (${confidence.modelVersion})` : ""}
          </p>
          {confidence && confidence.signals.length > 0 ? (
            <div className="grid gap-1.5 border-t border-border pt-2">
              <p className="text-xs font-medium text-muted-foreground">
                {t("entity.confidence.signalsLabel")}
              </p>
              {confidence.signals.map((sig) => {
                const sKey = signalKey(sig.kind);
                const weightPct = Math.round(sig.weight * 100);
                return (
                  <div
                    key={`${sig.kind}-${sig.weight}-${sig.detail}`}
                    className="grid gap-0.5 rounded-sm bg-surface-inset p-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-medium">
                      <span>{t(`entity.confidence.signals.${sKey}`)}</span>
                      <span className="text-muted-foreground tabular-nums">{weightPct}%</span>
                    </div>
                    {sig.detail ? <p className="text-muted-foreground">{sig.detail}</p> : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t("entity.confidence.noSignals")}</p>
          )}
        </div>
      </div>
    </>
  );
}
