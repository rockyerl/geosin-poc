import { expect, test } from "@playwright/test";

// Live project only (chromium-live). Needs the demo stack with Keycloak served on the app origin
// (WQ-007). The always-on TC-001 test is the unit test in src/lib/auth/oidc-client.test.ts.
test.skip(!process.env.GEOSINT_LIVE, "set GEOSINT_LIVE=1 with the demo stack running");

test("live: opening / ends at the same-origin Keycloak login", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;

  await page.goto("/");

  await page.waitForURL((url) => url.href.startsWith(`${origin}/realms/`));
  expect(new URL(page.url()).origin).toBe(origin);
});
