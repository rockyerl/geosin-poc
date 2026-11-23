import { expect, test } from "@playwright/test";

interface ViolationWindow {
  __cspViolations: string[];
}

test("TC-005 a session loads and changes preferences with zero requests outside the app origin", async ({
  page,
  baseURL,
}) => {
  const appOrigin = new URL(baseURL!).origin;
  const requestUrls: string[] = [];
  page.on("request", (request) => requestUrls.push(request.url()));
  await page.addInitScript(() => {
    const store = window as unknown as ViolationWindow;
    store.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      store.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  const response = await page.goto("/");
  await page.getByRole("combobox", { name: "Tema" }).selectOption("light");
  await page.getByRole("combobox", { name: "Bahasa" }).selectOption("en");
  await expect(page.getByRole("heading", { name: "Display preferences" })).toBeVisible();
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

  const violations = await page.evaluate(
    () => (window as unknown as ViolationWindow).__cspViolations,
  );
  expect(violations).toEqual([]);

  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["referrer-policy"]).toBe("no-referrer");
});
