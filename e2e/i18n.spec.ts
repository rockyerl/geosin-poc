import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

interface Tree {
  [key: string]: string | Tree;
}

function loadFlat(language: string): Record<string, string> {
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

test("TC-006 switching to English translates every visible string", async ({ page }) => {
  const id = loadFlat("id");
  const en = loadFlat("en");

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByText(id["app.tagline"]!)).toBeVisible();

  await page.getByRole("combobox", { name: id["preferences.language.label"]! }).selectOption("en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText(en["app.tagline"]!)).toBeVisible();
  // Option text is read from textContent: innerText of a closed <select> differs per browser.
  const optionTexts = await page.locator("option").allTextContents();
  const shown = `${await page.locator("body").textContent()}\n${optionTexts.join("\n")}`;

  for (const [key, value] of Object.entries(en)) {
    expect(shown, `en value for ${key}`).toContain(value);
  }

  // Language names stay as endonyms and "Bahasa Indonesia" contains the id word "Bahasa",
  // so they are removed before looking for leftover Indonesian strings.
  let remaining = shown;
  for (const [key, value] of Object.entries(en)) {
    if (key.startsWith("languageNames.")) remaining = remaining.replaceAll(value, "");
  }
  const leftovers = Object.entries(id)
    .filter(([key, value]) => value !== en[key])
    .filter(([, value]) => remaining.includes(value))
    .map(([key]) => key);
  expect(leftovers).toEqual([]);
});
