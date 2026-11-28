import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type Confidence, SignalKind } from "@/gen/geosint/common/v1/common_pb";
import { cn } from "@/lib/utils";

const INDICATOR_KINDS = new Set<SignalKind>([
  SignalKind.STYLOMETRY,
  SignalKind.FACE,
  SignalKind.CO_ACTIVITY,
  SignalKind.TEMPORAL_SYNC,
]);

export function hasIndicatorSignal(confidence?: Confidence): boolean {
  if (!confidence) return false;
  return confidence.signals.some((s) => INDICATOR_KINDS.has(s.kind));
}

// Labels non-proof algorithmic inferences such as stylometry, face or co-activity (CLAUDE.md §3 rule 5).
export function IndicatorLabel({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      title={t("entity.indicator.hint")}
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-sm border border-border bg-indicator px-1.5 text-xs font-medium text-indicator-foreground",
        className,
      )}
    >
      <Sparkles aria-hidden="true" className="size-3 shrink-0" />
      {t("entity.indicator.label")}
    </span>
  );
}
