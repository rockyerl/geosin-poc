import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page } from "@playwright/test";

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

export const CASE_ONE_TITLE = "Operasi Pesisir Utara (dummy)";
export const DEFAULT_PURPOSE = "Pemeriksaan awal (dummy)";

// The views that show a probe line fed by an RPC (spec 001/02), with their id nav label.
export const PROBE_VIEWS = [
  "nav.search",
  "nav.graph",
  "nav.map",
  "nav.timeline",
  "nav.notes",
] as const;

// From the case picker: select case-001, state a purpose and open it. The UI starts in Indonesian.
export async function pickCase(page: Page, purpose = DEFAULT_PURPOSE): Promise<void> {
  await expect(page.getByRole("heading", { name: id["cases.title"] })).toBeVisible();
  await page.getByRole("option", { name: CASE_ONE_TITLE }).click();
  await page.getByRole("textbox", { name: id["cases.purpose.label"] }).fill(purpose);
  await page.getByRole("button", { name: id["cases.open"] }).click();
  await expect(page).toHaveURL(/\/cases\/case-001\/search$/);
  // The URL changes before the router commits the shell (transition), so wait for the shell too.
  await expect(page.getByRole("navigation", { name: id["nav.label"] })).toBeVisible();
}

// Opens `path` (the mock roles come from its query string, read once at boot) and enters case-001.
export async function openCase(page: Page, path = "/", purpose = DEFAULT_PURPOSE): Promise<void> {
  await page.goto(path);
  await pickCase(page, purpose);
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
    // Wait for the new view first, so a probe left by the previous view is never read.
    const view = labelKey.split(".")[1];
    await expect(
      page.getByRole("heading", { name: id[`views.${view}.title`] as string, level: 2 }),
    ).toBeVisible();
    await expect(page.getByTestId("view-probe")).toHaveText(/\d/);
  }
}
