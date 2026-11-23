import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp, shellRoutes } from "@/test/render-app";

// TC-002 (no case, data routes blocked) is the e2e redirect test in e2e/shell.spec.ts; these are
// the unit-level guard rules behind it.
describe("CaseGuard", () => {
  it("redirects a data route to the case picker when no case is open", async () => {
    await renderApp({ routes: shellRoutes(), path: "/cases/case-001/map", activeCase: null });

    expect(await screen.findByTestId("route-picker")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/cases$/);
    expect(screen.queryByTestId("route-map")).not.toBeInTheDocument();
  });

  it("renders the route when the open case matches the URL", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/cases/case-001/map",
      activeCase: { id: "case-001", title: "Operasi Pesisir Utara (dummy)" },
    });

    expect(await screen.findByTestId("route-map")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/map");
  });

  it("redirects to the picker when the URL names a different case than the open one", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/cases/case-002/map",
      activeCase: { id: "case-001", title: "Operasi Pesisir Utara (dummy)" },
    });

    expect(await screen.findByTestId("route-picker")).toBeInTheDocument();
    expect(screen.queryByTestId("route-map")).not.toBeInTheDocument();
  });

  it("redirects to the picker when the case is open but the purpose is empty", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/cases/case-001/map",
      activeCase: { id: "case-001", title: "Operasi Pesisir Utara (dummy)", purpose: "" },
    });

    expect(await screen.findByTestId("route-picker")).toBeInTheDocument();
    expect(screen.queryByTestId("route-map")).not.toBeInTheDocument();
  });
});
