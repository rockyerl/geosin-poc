import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { AppHeader } from "./app-header";

const PATH = "/cases/case-001/map";

function renderTopHeader(roles: Parameters<typeof renderApp>[0]["roles"] = ["analyst"]) {
  return renderApp({
    routes: [
      {
        path: "/cases/:caseId",
        element: <AppHeader onChangePurpose={() => {}} onOpenPalette={() => {}} />,
        children: [{ path: "map", element: null }],
      },
    ],
    path: PATH,
    roles,
  });
}

describe("TopNav inside AppHeader", () => {
  it("TC-004 exposes only the four GEOSINT views (Map, Search, Link chart, Timeline) in the top bar", async () => {
    await renderTopHeader(["analyst", "auditor", "admin"]);

    const header = await screen.findByRole("banner");
    expect(within(header).getByText(id.app.name)).toBeInTheDocument();

    const nav = within(header).getByRole("navigation", { name: id.nav.label });
    const links = within(nav).getAllByRole("link");

    expect(links.map((l) => l.textContent)).toEqual([
      id.nav.map,
      id.nav.search,
      id.nav.graph,
      id.nav.timeline,
    ]);
  });

  it("marks the link of the current view as the current page", async () => {
    await renderTopHeader(["analyst"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });

    expect(within(nav).getByRole("link", { name: id.nav.map })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: id.nav.search })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
