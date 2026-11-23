import { expect, type Page, test } from "@playwright/test";
import { en, id, openUserMenu, pickCase } from "./helpers";

// Keys whose text is on screen in the shell (Search view, analyst) and on the case picker.
// Interpolated strings and aria-only strings are left out; the leftover check below still covers them.
const SHELL_KEYS = [
  "app.name",
  "nav.search",
  "nav.graph",
  "nav.map",
  "nav.timeline",
  "nav.notes",
  "palette.open",
  "shell.switchCase",
  "shell.logout",
  "preferences.title",
  "preferences.theme.label",
  "preferences.theme.system",
  "preferences.theme.light",
  "preferences.theme.dark",
  "preferences.density.label",
  "preferences.density.compact",
  "preferences.density.comfortable",
  "preferences.language.label",
  "languageNames.id",
  "languageNames.en",
  "views.search.title",
  "views.search.description",
] as const;

const PICKER_KEYS = [
  "app.tagline",
  "cases.title",
  "cases.subtitle",
  "cases.filter",
  "cases.showClosed",
  "cases.purpose.label",
  "cases.purpose.hint",
  "cases.open",
  "cases.new",
] as const;

// Option text is read from textContent: innerText of a closed <select> differs per browser.
async function visibleText(page: Page): Promise<string> {
  const optionTexts = await page.locator("option").allTextContents();
  return `${await page.locator("body").textContent()}\n${optionTexts.join("\n")}`;
}

// Language names stay as endonyms and "Bahasa Indonesia" contains the id word "Bahasa",
// so they are removed before looking for leftover Indonesian strings.
function leftoverIndonesian(shown: string): string[] {
  let remaining = shown;
  for (const [key, value] of Object.entries(en)) {
    if (key.startsWith("languageNames.")) remaining = remaining.replaceAll(value, "");
  }
  return Object.entries(id)
    .filter(([key, value]) => value !== en[key])
    .filter(([, value]) => remaining.includes(value))
    .map(([key]) => key);
}

// The preferences panel moved into the user menu in web 001/02, and the strings of the whole
// app are never on screen at once, so this checks the two screens an analyst sees first: the
// shell and the case picker. It needs a re-run (TC-006 was ticked on the old single-screen page).
test("TC-006 switching to English translates every visible string", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByText(id["app.tagline"] as string)).toBeVisible();
  await pickCase(page, "Routine check (dummy)");

  await openUserMenu(page);
  await page.getByRole("combobox", { name: id["preferences.language.label"] }).selectOption("en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const shell = await visibleText(page);
  for (const key of SHELL_KEYS) {
    expect(shell, `en value for ${key}`).toContain(en[key] as string);
  }
  expect(leftoverIndonesian(shell)).toEqual([]);

  await page.getByRole("button", { name: en["shell.switchCase"] }).click();
  await expect(page.getByRole("heading", { name: en["cases.title"] })).toBeVisible();
  const picker = await visibleText(page);
  for (const key of PICKER_KEYS) {
    expect(picker, `en value for ${key}`).toContain(en[key] as string);
  }
  expect(leftoverIndonesian(picker)).toEqual([]);
});
