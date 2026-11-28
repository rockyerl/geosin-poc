export type IndonesiaTimezone = "UTC" | "WIB" | "WITA" | "WIT";

export const TIMEZONE_OFFSETS: Record<IndonesiaTimezone, number> = {
  UTC: 0,
  WIB: 7,
  WITA: 8,
  WIT: 9,
};

// Rotates a 168-element UTC hour-of-week histogram (Monday 00:00 = index 0) forward by offsetHours.
// For example, UTC slot 13 (Monday 13:00 UTC) moves to slot 20 (Monday 20:00 WIB) when offset = +7.
export function shiftHourOfWeekHistogram(
  utcHistogram: readonly number[],
  timezone: IndonesiaTimezone,
): number[] {
  const offset = TIMEZONE_OFFSETS[timezone];
  const result = Array.from({ length: 168 }, () => 0);
  for (let i = 0; i < 168; i++) {
    const val = utcHistogram[i] ?? 0;
    const target = (((i + offset) % 168) + 168) % 168;
    result[target] = val;
  }
  return result;
}
