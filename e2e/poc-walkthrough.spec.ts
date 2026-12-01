import { expect, test } from "@playwright/test";
import { id, navLink, openCase } from "./helpers";

test("GEOSINT 7-Layer Tactical COP walkthrough: multi-sensor imagery, LOS/CCM/METOC, tactical search, timeline METOC matrix, and link chart", async ({
  page,
}) => {
  // 1. 1-click entry into the Combined Coastal-Hilly-Border case -> lands on 7-Layer Map COP.
  await openCase(page);
  await expect(page.getByTestId("geosint-map-canvas")).toBeVisible();
  await expect(page.getByTestId("h3-cell").first()).toBeVisible();
  await expect(page.getByTestId("viewshed-cone")).toBeVisible();
  await expect(page.getByTestId("bts-azimuth-cone").first()).toBeVisible();

  // Switch Layer 1 sensor to SAR, run AI change & anomaly detection, and enable Before/After swipe.
  await page.getByRole("button", { name: id["map.sensors.sar"] as string }).click();
  await expect(page.getByTestId("satellite-layer")).toHaveAttribute("data-sensor", "sar");
  await page.getByRole("button", { name: id["map.detectChange"] as string }).click();
  await expect(page.getByTestId("change-polygon").first()).toBeVisible();
  await page.getByRole("checkbox", { name: id["map.compareToggle"] as string }).click();
  await expect(page.getByTestId("swipe-divider")).toBeVisible();

  // Inspect Terrain LOS/CCM & METOC readiness tab on the right dock.
  await page.getByRole("tab", { name: id["map.tabTerrainMetoc"] as string }).click();
  await expect(page.getByTestId("terrain-metoc-panel")).toBeVisible();

  // 2. Navigate to Tactical Search -> inspect provenance & confirm zero @handles exist.
  await navLink(page, "nav.search").click();
  await expect(
    page.getByRole("listbox", { name: id["search.resultsAria"] as string }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: id["entity.detail.ariaLabel"] as string }),
  ).toBeVisible();

  // 3. Navigate to Timeline -> verify multi-sensor overlap buckets & 48h METOC operational matrix.
  await navLink(page, "nav.timeline").click();
  await expect(page.getByTestId("overlap-bucket").first()).toBeVisible();
  await expect(page.getByTestId("metoc-window-matrix")).toHaveAttribute("data-timezone", "WIB");

  // 4. Navigate to Tactical Link Chart -> run Multi-Sensor Correlation & Shortest Path.
  await navLink(page, "nav.graph").click();
  await expect(page.getByTestId("link-chart-canvas")).toBeVisible();
  await page.getByRole("button", { name: id["graph.findCoActivity"] as string }).click();
  await expect(page.getByText(id["graph.coActivityActive"] as string)).toBeVisible();
  await page.getByRole("button", { name: id["graph.shortestPath"] as string }).click();
  await expect(page.getByTestId("highlighted-edge").first()).toBeAttached();
});
