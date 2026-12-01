import { describe, expect, it } from "vitest";
import {
  ALL_SUB_LAYERS,
  buildMetocWindowSeries,
  computeMobilitySummaries,
  computeSpotElevationMeters,
  computeViewshed,
  LAYER_GROUPS,
  OBSERVER_POSTS,
} from "./tactical-layers";

describe("tactical-layers domain calculations (Spec 007)", () => {
  it("TC-703 defines all 7 GEOSINT layer groups and 22 sub-layers (1a..7b)", () => {
    expect(LAYER_GROUPS.map((g) => g.id)).toEqual(["L1", "L2", "L3", "L4", "L5", "L6", "L7"]);
    expect(ALL_SUB_LAYERS).toHaveLength(22);
    expect(ALL_SUB_LAYERS[0]).toBe("1a");
    expect(ALL_SUB_LAYERS[21]).toBe("7b");
  });

  it("TC-703 models coastal water (0m) and interior border ridge (>300m) deterministically", () => {
    expect(computeSpotElevationMeters(4.11, 117.92)).toBe(0);
    expect(computeSpotElevationMeters(4.185, 117.738)).toBeGreaterThan(300);
  });

  it("TC-703 computes deterministic Viewshed/LOS sectors with both visible and terrain-shadowed rays", () => {
    const ridgePost = OBSERVER_POSTS[1]!;
    const los = computeViewshed(ridgePost, ridgePost.defaultTowerM, 10);

    expect(los.rays).toHaveLength(36);
    expect(los.coveragePct).toBeGreaterThan(10);
    expect(los.coveragePct).toBeLessThan(100);
    expect(los.rays.some((r) => r.obstructed)).toBe(true);
    expect(los.rays.some((r) => !r.obstructed)).toBe(true);
  });

  it("TC-703 computes Cross-Country Mobility speeds across GO, SLOW_GO and NO_GO zones", () => {
    const wheeled = computeMobilitySummaries("wheeled4x4");
    const foot = computeMobilitySummaries("foot");

    expect(wheeled.find((z) => z.rating === "GO")?.speedKmh).toBeGreaterThan(40);
    expect(wheeled.find((z) => z.zoneId === "ccm-mangrove-swamp")?.speedKmh).toBe(0);
    expect(foot.find((z) => z.zoneId === "ccm-mangrove-swamp")?.speedKmh).toBeGreaterThan(0);
  });

  it("TC-707 builds 48-hour METOC weather & tidal readiness slots and shifts timezones cleanly", () => {
    const utc = buildMetocWindowSeries("UTC");
    const wib = buildMetocWindowSeries("WIB");
    const wita = buildMetocWindowSeries("WITA");

    expect(utc).toHaveLength(16);
    expect(utc[0]?.displayLabel).toBe("H1 00:00");
    expect(wib[0]?.displayLabel).toBe("H1 07:00");
    expect(wita[0]?.displayLabel).toBe("H1 08:00");
    expect(utc.some((s) => s.landingReadiness === "GO")).toBe(true);
    expect(utc.some((s) => s.uavReadiness === "NO_GO")).toBe(true);
  });
});
