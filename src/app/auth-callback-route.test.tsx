import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp, shellRoutes } from "@/test/render-app";

// router.tsx only exports a browser router built at import time, so this renders the mirrored
// route table from the test harness (shellRoutes) at the callback path.
describe("/auth/callback route", () => {
  it("redirects to /cases instead of the not-found page", async () => {
    await renderApp({
      routes: shellRoutes(),
      path: "/auth/callback?code=abc&state=xyz",
      activeCase: null,
    });

    expect(await screen.findByTestId("route-picker")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/cases$/);
  });
});
