import { expect, test } from "@playwright/test";
import {
  CASE_ONE_TITLE,
  DEFAULT_PURPOSE,
  id,
  navLink,
  openCase,
  openUserMenu,
  pickCase,
  visitProbeViews,
} from "./helpers";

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

test("TC-010 1-click case entry lands on Map and keeps the case title and purpose in the header", async ({
  page,
}) => {
  await openCase(page);

  const header = page.locator("header");
  await expect(header.getByRole("heading", { name: CASE_ONE_TITLE })).toBeVisible();
  await expect(
    header.getByRole("button", {
      name: `${id["shell.changePurpose"]}: ${DEFAULT_PURPOSE}`,
    }),
  ).toBeVisible();
});

test("TC-004 only the four GEOSINT views appear in navigation and removed routes show not-found", async ({
  page,
}) => {
  await openCase(page, "/?mockRoles=analyst,auditor,admin");

  const links = page.getByRole("navigation", { name: id["nav.label"] }).getByRole("link");
  await expect(links).toHaveText([
    id["nav.map"] as string,
    id["nav.search"] as string,
    id["nav.graph"] as string,
    id["nav.timeline"] as string,
  ]);

  await page.goto("/cases/case-001/audit");
  await expect(page.getByText(id["views.notFound"] as string)).toBeVisible();
});

test("TC-008 every nav view loads fixture data from the mock API", async ({ page }) => {
  await openCase(page);

  await visitProbeViews(page);
});

test("Ctrl+K opens the palette and Enter on the Link chart command navigates to the graph", async ({
  page,
}) => {
  await openCase(page);
  await expect(page.getByTestId("view-probe")).not.toBeEmpty();

  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: id["palette.placeholder"] });
  await expect(input).toBeFocused();
  await input.fill(id["nav.graph"] as string);
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/cases\/case-001\/graph$/);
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
  const height = () => navLink(page, "nav.map").evaluate((el) => el.getBoundingClientRect().height);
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
  await expect(switchCase).toBeHidden();

  await openUserMenu(page);
  await switchCase.click();

  await expect(page).toHaveURL(/\/cases$/);
  await pickCase(page);
});
