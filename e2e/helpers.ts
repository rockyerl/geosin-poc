import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page } from "@playwright/test";
import { OSM_TILE_ORIGIN } from "../config/map-providers";

interface Tree {
  [key: string]: string | Tree;
}

// Reads the locale file so tests assert the real strings and not copies of them.
export function loadFlat(language: "id" | "en"): Record<string, string> {
  const path = resolve(process.cwd(), "src", "locales", language, "common.json");
  const flatten = (tree: Tree, prefix: string): Record<string, string> => {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(tree)) {
      const name = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "string") result[name] = value;
      else Object.assign(result, flatten(value, name));
    }
    return result;
  };
  return flatten(JSON.parse(readFileSync(path, "utf8")) as Tree, "");
}

export const id = loadFlat("id");
export const en = loadFlat("en");

export const CASE_ONE_TITLE = "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)";
export const DEFAULT_PURPOSE = id["cases.purpose.default"] as string;

// The four analytical GEOSINT views fed by RPCs.
export const PROBE_VIEWS = ["nav.map", "nav.search", "nav.graph", "nav.timeline"] as const;

const osmTileReferers = new WeakMap<Page, string[]>();

export async function mockOsmTiles(page: Page): Promise<string[]> {
  const existing = osmTileReferers.get(page);
  if (existing) return existing;

  const referers: string[] = [];
  osmTileReferers.set(page, referers);
  await page.route(`${OSM_TILE_ORIGIN}/**`, async (route) => {
    const referer = route.request().headers().referer;
    if (referer) referers.push(referer);
    await route.fulfill({
      status: 200,
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
        "base64",
      ),
    });
  });
  return referers;
}

// From the case picker: open case-001 (1-click with default purpose, or fill a custom purpose).
export async function pickCase(page: Page, customPurpose?: string): Promise<void> {
  await expect(page.getByRole("heading", { name: id["cases.title"] })).toBeVisible();
  await expect(page.getByRole("option", { name: CASE_ONE_TITLE })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await mockOsmTiles(page);
  if (customPurpose !== undefined) {
    await page.getByRole("textbox", { name: id["cases.purpose.label"] }).fill(customPurpose);
  }
  await page.getByRole("button", { name: id["cases.open"] }).click();
  await expect(page).toHaveURL(/\/cases\/case-001\/map$/);
  await expect(page.getByRole("navigation", { name: id["nav.label"] })).toBeVisible();
}

export async function openCase(page: Page, path = "/", customPurpose?: string): Promise<void> {
  await page.goto(path);
  await pickCase(page, customPurpose);
}

export async function openUserMenu(page: Page): Promise<void> {
  await page.getByRole("button", { name: id["shell.userMenu"] }).click();
}

export function navLink(page: Page, labelKey: string) {
  return page
    .getByRole("navigation", { name: id["nav.label"] })
    .getByRole("link", { name: id[labelKey] as string, exact: true });
}

// Visits each probe view from the sidebar and waits for its RPC-fed probe line.
export async function visitProbeViews(page: Page): Promise<void> {
  for (const labelKey of PROBE_VIEWS) {
    await navLink(page, labelKey).click();
    const view = labelKey.split(".")[1];
    await expect(
      page.getByRole("heading", { name: id[`views.${view}.title`] as string, level: 2 }),
    ).toBeVisible();
    await expect(page.getByTestId("view-probe")).toHaveText(/\d/);
  }
}
