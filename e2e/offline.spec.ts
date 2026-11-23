import { expect, test } from "@playwright/test";
import { en, id, openUserMenu, pickCase, visitProbeViews } from "./helpers";

interface ViolationWindow {
  __cspViolations: string[];
}

test("TC-005 a full session loads with zero requests outside the app origin and no failed responses", async ({
  page,
  baseURL,
}) => {
  const appOrigin = new URL(baseURL!).origin;
  const requestUrls: string[] = [];
  const failed: string[] = [];
  page.on("request", (request) => requestUrls.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  await page.addInitScript(() => {
    const store = window as unknown as ViolationWindow;
    store.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      store.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  // Pick a case, visit every data view, then change preferences from the user menu.
  const response = await page.goto("/");
  await pickCase(page);
  await visitProbeViews(page);
  await openUserMenu(page);
  await page.getByRole("combobox", { name: id["preferences.theme.label"] }).selectOption("light");
  await page.getByRole("combobox", { name: id["preferences.language.label"] }).selectOption("en");
  await expect(page.getByRole("heading", { name: en["preferences.title"] })).toBeVisible();
  // Not "networkidle": it is unreliable (can hang in Firefox). The only lazy loads after the
  // switches are font files, so wait until every pending font load has settled.
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  // data:/blob: URLs never leave the browser, so only network schemes are checked.
  const networkUrls = requestUrls.filter((url) => /^https?:/.test(url));
  expect(networkUrls.length).toBeGreaterThan(0);
  const foreign = networkUrls.filter((url) => new URL(url).origin !== appOrigin);
  expect(foreign).toEqual([]);
  // The favicon is self-hosted now, so nothing in the session may 404.
  expect(failed).toEqual([]);

  const violations = await page.evaluate(
    () => (window as unknown as ViolationWindow).__cspViolations,
  );
  expect(violations).toEqual([]);

  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["referrer-policy"]).toBe("no-referrer");
});
