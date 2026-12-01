import { type IndonesiaTimezone, TIMEZONE_OFFSET_HOURS } from "@/lib/tactical-layers";

export type { IndonesiaTimezone };
export { TIMEZONE_OFFSET_HOURS };

// Shifts a 168-bin (Monday 00:00 .. Sunday 23:00) UTC histogram into an Indonesian timezone.
export function shiftHourOfWeekHistogram(
  utcBins: readonly number[],
  timezone: IndonesiaTimezone,
): number[] {
  const offset = TIMEZONE_OFFSET_HOURS[timezone];
  const out = Array.from({ length: 168 }, () => 0);
  for (let i = 0; i < 168; i++) {
    const val = utcBins[i] ?? 0;
    const shifted = (i + offset) % 168;
    out[shifted] = val;
  }
  return out;
}
