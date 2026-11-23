import { expect, test } from "@playwright/test";

const STORAGE_KEY = "geosint-preferences";
const HAS_DARK = /(^|\s)dark(\s|$)/;

// Aborting every script except theme-init.js proves the first paint is decided by that script
// alone, before React runs.
test.describe("first paint without the app bundle", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/*", (route) => {
      const request = route.request();
      const isOtherScript =
        request.resourceType() === "script" && new URL(request.url()).pathname !== "/theme-init.js";
      return isOtherScript ? route.abort() : route.continue();
    });
  });

  test("a fresh visit paints dark", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveClass(HAS_DARK);
  });

  test("a stored light theme paints light", async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => window.localStorage.setItem(key as string, value as string),
      [
        STORAGE_KEY,
        JSON.stringify({
          state: { theme: "light", density: "compact", language: "id" },
          version: 0,
        }),
      ],
    );

    await page.goto("/");

    await expect(page.locator("html")).not.toHaveClass(HAS_DARK);
  });
});

test("TC-009 a first visit is dark and a chosen light theme persists after reload", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(HAS_DARK);

  await page.getByRole("combobox", { name: "Tema" }).selectOption("light");
  await expect(page.locator("html")).not.toHaveClass(HAS_DARK);

  await page.reload();

  await expect(page.locator("html")).not.toHaveClass(HAS_DARK);
  await expect(page.getByRole("combobox", { name: "Tema" })).toHaveValue("light");
  await expect(page.getByRole("combobox", { name: "Tema" }).locator("option:checked")).toHaveText(
    "Terang",
  );
});
