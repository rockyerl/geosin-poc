import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: "http://127.0.0.1:4173",
  },
  projects: [
    {
      name: "chromium-mock",
      testIgnore: "**/*.live.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } },
    },
    // Firefox is a target browser (WQ-003).
    {
      name: "firefox-mock",
      testIgnore: "**/*.live.spec.ts",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: "chromium-live",
      testMatch: "**/*.live.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } },
    },
  ],
  webServer: {
    command: "pnpm build && pnpm preview",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    // Process env beats .env, so a developer's .env cannot flip the e2e build to live.
    env: { VITE_API_MODE: "mock" },
  },
});
