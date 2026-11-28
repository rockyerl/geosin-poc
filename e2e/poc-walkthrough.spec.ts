import { expect, test } from "@playwright/test";
import { id, navLink, openCase } from "./helpers";

test("GEOSINT POC walkthrough: satellite change detection, narrative H3 correlation, timeline overlap, search, and actor link chart", async ({
  page,
}) => {
  // 1. 1-click entry into the Northern Coastal Corridor POC case -> lands on Map + Satellite.
  await openCase(page);
  await expect(page.getByTestId("geosint-map-canvas")).toBeVisible();
  await expect(page.getByTestId("h3-cell").first()).toBeVisible();

  // Run AI satellite land-change detection and Before/After swipe compare.
  await page.getByRole("button", { name: id["map.detectChange"] }).click();
  await expect(page.getByTestId("change-polygon").first()).toBeVisible();
  await page.getByRole("checkbox", { name: id["map.compareToggle"] }).click();
  await expect(page.getByTestId("swipe-divider")).toBeVisible();

  // 2. Navigate to Entity Search -> inspect narrative & actor provenance.
  await navLink(page, "nav.search").click();
  await expect(page.getByRole("listbox", { name: id["search.resultsAria"] })).toBeVisible();
  await expect(page.getByRole("region", { name: id["entity.detail.ariaLabel"] })).toBeVisible();

  // 3. Navigate to Timeline -> verify simultaneous overlap buckets & WIB 7x24 grid.
  await navLink(page, "nav.timeline").click();
  await expect(page.getByTestId("overlap-bucket").first()).toBeVisible();
  await expect(page.getByTestId("hour-of-week-grid")).toHaveAttribute("data-timezone", "WIB");

  // 4. Navigate to Actor Link Chart -> run Co-Activity & Shortest Path.
  await navLink(page, "nav.graph").click();
  await expect(page.getByTestId("link-chart-canvas")).toBeVisible();
  await page.getByRole("button", { name: id["graph.findCoActivity"] }).click();
  await expect(page.getByText(id["graph.coActivityActive"] as string)).toBeVisible();
  await page.getByRole("button", { name: id["graph.shortestPath"] }).click();
  await expect(page.getByTestId("highlighted-edge").first()).toBeAttached();
});
