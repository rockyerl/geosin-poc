import { CloudRain, Waves, Wind } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DummyBadge } from "@/components/dummy-badge";
import {
  buildMetocWindowSeries,
  type IndonesiaTimezone,
  type OperationalReadiness,
} from "@/lib/tactical-layers";
import { cn } from "@/lib/utils";

function statusClass(status: OperationalReadiness): string {
  if (status === "GO") return "border-success bg-success-muted text-foreground";
  if (status === "MARGINAL") return "border-warning bg-warning-muted text-foreground";
  return "border-destructive bg-destructive text-destructive-foreground";
}

export interface MetocWindowMatrixProps {
  timezone: IndonesiaTimezone;
}

export function MetocWindowMatrix({ timezone }: MetocWindowMatrixProps) {
  const { t } = useTranslation();
  const slots = useMemo(() => buildMetocWindowSeries(timezone), [timezone]);

  return (
    <section
      data-testid="metoc-window-matrix"
      data-timezone={timezone}
      aria-label={t("timeline.metocAria")}
      className="grid gap-2.5 rounded-lg border border-border bg-card p-3 shadow-elevation-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid gap-0.5">
          <h3 className="text-sm font-semibold text-foreground">
            {t("timeline.metocTitle")} ({timezone})
          </h3>
          <p className="text-xs text-muted-foreground">{t("timeline.metocSubtitle")}</p>
        </div>
        <DummyBadge />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-1.5 pr-3 font-medium">{t("timeline.metocCols.window")}</th>
              <th className="py-1.5 pr-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Wind aria-hidden="true" className="size-3" />
                  {t("timeline.metocCols.wind")}
                </span>
              </th>
              <th className="py-1.5 pr-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <CloudRain aria-hidden="true" className="size-3" />
                  {t("timeline.metocCols.visRain")}
                </span>
              </th>
              <th className="py-1.5 pr-3 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Waves aria-hidden="true" className="size-3" />
                  {t("timeline.metocCols.tideSea")}
                </span>
              </th>
              <th className="py-1.5 pr-3 font-medium">{t("timeline.metocCols.uav")}</th>
              <th className="py-1.5 font-medium">{t("timeline.metocCols.landing")}</th>
            </tr>
          </thead>
          <tbody>
            {slots.slice(0, 8).map((slot) => (
              <tr key={slot.offsetHour} className="border-b border-border last:border-b-0">
                <td className="py-1.5 pr-3 font-mono font-medium text-foreground">
                  {slot.displayLabel}
                </td>
                <td className="py-1.5 pr-3 font-mono text-foreground">
                  {slot.windDirDeg}° · {slot.windKt} kt
                </td>
                <td className="py-1.5 pr-3 font-mono text-muted-foreground">
                  {slot.visibilityKm} km · {slot.rainMmHr} mm/h ({slot.cloudPct}%)
                </td>
                <td className="py-1.5 pr-3 font-mono text-foreground">
                  +{slot.tideMeters}m · Hs {slot.waveHsMeters}m · {slot.currentKt} kt
                </td>
                <td className="py-1.5 pr-3">
                  <span
                    className={cn(
                      "inline-block rounded-xs border px-1.5 py-0.5 font-mono font-semibold",
                      statusClass(slot.uavReadiness),
                    )}
                  >
                    {slot.uavReadiness}
                  </span>
                </td>
                <td className="py-1.5">
                  <span
                    className={cn(
                      "inline-block rounded-xs border px-1.5 py-0.5 font-mono font-semibold",
                      statusClass(slot.landingReadiness),
                    )}
                  >
                    {slot.landingReadiness}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
