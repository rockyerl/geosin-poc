import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { Sidebar } from "./sidebar";

const PATH = "/cases/case-001/map";

function renderSidebar(roles: Parameters<typeof renderApp>[0]["roles"] = ["analyst"]) {
  return renderApp({
    // Same nesting as the app: a splat route would resolve the relative links one level too deep.
    routes: [
      {
        path: "/cases/:caseId",
        element: <Sidebar />,
        children: [{ path: "map", element: null }],
      },
    ],
    path: PATH,
    roles,
  });
}

describe("Sidebar", () => {
  it("TC-004 exposes only the four GEOSINT views (Map, Search, Link chart, Timeline) in the sidebar", async () => {
    await renderSidebar(["analyst", "auditor", "admin"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });
    const links = within(nav).getAllByRole("link");

    expect(links.map((l) => l.textContent)).toEqual([
      id.nav.map,
      id.nav.search,
      id.nav.graph,
      id.nav.timeline,
    ]);
  });

  it("marks the link of the current view as the current page", async () => {
    await renderSidebar(["analyst"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });

    expect(within(nav).getByRole("link", { name: id.nav.map })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: id.nav.search })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("toggles aria-expanded on the collapse button and hides the labels visually", async () => {
    const user = userEvent.setup();
    await renderSidebar(["analyst"]);
    const toggle = await screen.findByRole("button", { name: id.nav.collapse });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const label = screen.getByText(id.nav.map);
    expect(label).not.toHaveClass("sr-only");

    await user.click(toggle);

    const expand = screen.getByRole("button", { name: id.nav.expand });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(id.nav.map)).toHaveClass("sr-only");
    // Still reachable by name for screen readers and as a tooltip.
    expect(screen.getByRole("link", { name: id.nav.map })).toHaveAttribute("title", id.nav.map);
  });
});
