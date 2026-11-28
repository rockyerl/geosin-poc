import { useTranslation } from "react-i18next";
import { type IndonesiaTimezone, shiftHourOfWeekHistogram } from "./timezone-grid";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

export function HourOfWeekGrid({
  utcHistogram,
  timezone,
  entityLabel,
}: {
  utcHistogram: readonly number[];
  timezone: IndonesiaTimezone;
  entityLabel: string;
}) {
  const { t } = useTranslation();
  const shifted = shiftHourOfWeekHistogram(utcHistogram, timezone);
  const maxVal = Math.max(1, ...shifted);

  return (
    <div
      data-testid="hour-of-week-grid"
      data-timezone={timezone}
      className="grid gap-2 rounded-lg border border-border bg-card p-3 shadow-elevation-1"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          {t("timeline.rhythmTitle")} · <span className="font-condensed">{entityLabel}</span>
        </h3>
        <span className="font-mono text-xs font-medium text-muted-foreground">{timezone}</span>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-96 gap-1">
          <div className="flex items-center gap-1 text-xs text-subtle-foreground tabular-nums">
            <span className="w-16 shrink-0" />
            <div className="grid flex-1 grid-cols-24 gap-0.5">
              {HOURS.map((h) => (
                <span key={h} className="text-center text-xs">
                  {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
                </span>
              ))}
            </div>
          </div>

          {DAY_KEYS.map((dayKey, dow) => (
            <div key={dayKey} className="flex items-center gap-1">
              <span className="w-16 shrink-0 truncate pr-1 text-xs font-medium text-muted-foreground">
                {t(`timeline.days.${dayKey}`)}
              </span>
              <div className="grid flex-1 grid-cols-24 gap-0.5">
                {HOURS.map((hour) => {
                  const slot = dow * 24 + hour;
                  const count = shifted[slot] ?? 0;
                  const opacity =
                    count === 0 ? 0.08 : Math.min(0.95, 0.22 + (count / maxVal) * 0.73);
                  return (
                    <div
                      key={`${dayKey}-${hour}`}
                      data-testid={`rhythm-cell-${dow}-${hour}`}
                      data-count={count}
                      title={`${t(`timeline.days.${dayKey}`)} ${String(hour).padStart(2, "0")}:00 ${timezone}: ${count}`}
                      style={{
                        backgroundColor: count === 0 ? "var(--muted)" : "var(--confidence-high)",
                        opacity,
                      }}
                      className="h-4 rounded-xs border border-border/40"
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
