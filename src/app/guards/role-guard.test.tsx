import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp, shellRoutes } from "@/test/render-app";

const CASE = { id: "case-001", title: "Operasi Pesisir Utara (dummy)" };

// The guard only hides the route; the gateway enforces the role (CLAUDE.md, spec 001).
describe("RoleGuard", () => {
  it("sends an analyst who opens the audit URL back to the search view", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/cases/case-001/audit",
      activeCase: CASE,
      roles: ["analyst"],
    });

    expect(await screen.findByTestId("route-search")).toBeInTheDocument();
    expect(screen.queryByTestId("route-audit")).not.toBeInTheDocument();
  });

  it("renders the audit route for an auditor", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/cases/case-001/audit",
      activeCase: CASE,
      roles: ["auditor"],
    });

    expect(await screen.findByTestId("route-audit")).toBeInTheDocument();
  });
});
