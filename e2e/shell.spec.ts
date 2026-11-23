import { expect, test } from "@playwright/test";
import { id, navLink, openCase, openUserMenu, pickCase, visitProbeViews } from "./helpers";

test("TC-002 a data route with no open case redirects to the case picker", async ({ page }) => {
  await page.goto("/cases/case-001/map");

  await expect(page).toHaveURL(/\/cases$/);
  await expect(page.getByRole("heading", { name: id["cases.title"] })).toBeVisible();
  await expect(page.getByRole("navigation", { name: id["nav.label"] })).toHaveCount(0);
});

test("a reload inside a case returns to the picker, so a stale case never carries over", async ({
  page,
}) => {
  await openCase(page);

  await page.reload();

  await expect(page).toHaveURL(/\/cases$/);
  await expect(page.getByRole("heading", { name: id["cases.title"] })).toBeVisible();
});

test("the header keeps the case title and the purpose in view", async ({ page }) => {
  await openCase(page);

  const header = page.locator("header");
  await expect(
    header.getByRole("heading", { name: "Operasi Pesisir Utara (dummy)" }),
  ).toBeVisible();
  await expect(header.getByRole("button", { name: /Pemeriksaan awal \(dummy\)/ })).toBeVisible();
});

test("TC-004 the default analyst has no Audit link", async ({ page }) => {
  await openCase(page);

  await expect(navLink(page, "nav.search")).toBeVisible();
  await expect(navLink(page, "nav.audit")).toHaveCount(0);
});

test("TC-008 every nav view loads fixture data from the mock API", async ({ page }) => {
  await openCase(page);

  await visitProbeViews(page);
});

test("an auditor sees Audit and its probe loads", async ({ page }) => {
  await openCase(page, "/?mockRoles=auditor");

  await navLink(page, "nav.audit").click();

  await expect(
    page.getByRole("heading", { name: id["views.audit.title"], level: 2 }),
  ).toBeVisible();
  await expect(page.getByTestId("view-probe")).toHaveText(/\d/);
});

test("Ctrl+K opens the palette and Enter on the Map command navigates to the map", async ({
  page,
}) => {
  await openCase(page);
  // Data on screen means the layout's effects, including the Ctrl+K listener, have run.
  await expect(page.getByTestId("view-probe")).not.toBeEmpty();

  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: id["palette.placeholder"] });
  await expect(input).toBeFocused();
  await input.fill(id["nav.map"] as string);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/cases\/case-001\/map$/);
  await expect(input).toHaveCount(0);
});

test("the DUMMY indicator is visible in the header", async ({ page }) => {
  await openCase(page);

  await expect(
    page.locator("header").getByText(id["shell.dummy.label"] as string, { exact: true }),
  ).toBeVisible();
});

test("comfortable density makes a nav row 40 px tall, compact 32 px", async ({ page }) => {
  await openCase(page);
  const height = () =>
    navLink(page, "nav.search").evaluate((el) => el.getBoundingClientRect().height);
  expect(await height()).toBe(32);

  await openUserMenu(page);
  await page
    .getByRole("combobox", { name: id["preferences.density.label"] })
    .selectOption("comfortable");

  await expect.poll(height).toBe(40);
});

test("Switch case in the user menu returns to the picker and drops the open case", async ({
  page,
}) => {
  await openCase(page);
  const switchCase = page.getByRole("button", { name: id["shell.switchCase"] });
  // The menu is a closed popover until its trigger is used (a display class once kept it open).
  await expect(switchCase).toBeHidden();

  await openUserMenu(page);
  await switchCase.click();

  await expect(page).toHaveURL(/\/cases$/);
  await pickCase(page);
});
