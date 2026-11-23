import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { Sidebar } from "./sidebar";

const PATH = "/cases/case-001/search";

function renderSidebar(roles: Parameters<typeof renderApp>[0]["roles"]) {
  return renderApp({
    // Same nesting as the app: a splat route would resolve the relative links one level too deep.
    routes: [
      {
        path: "/cases/:caseId",
        element: <Sidebar />,
        children: [{ path: "search", element: null }],
      },
    ],
    path: PATH,
    roles,
  });
}

// TC-004 (analyst: Audit nav hidden) is the e2e test in e2e/shell.spec.ts; these are the
// component-level checks behind it.
describe("Sidebar", () => {
  it("shows no Audit link to an analyst", async () => {
    await renderSidebar(["analyst"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });

    expect(within(nav).getByRole("link", { name: id.nav.search })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: id.nav.audit })).not.toBeInTheDocument();
  });

  it("shows the Audit link to an auditor", async () => {
    await renderSidebar(["auditor"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });

    expect(within(nav).getByRole("link", { name: id.nav.audit })).toBeInTheDocument();
  });

  it("marks the link of the current view as the current page", async () => {
    await renderSidebar(["analyst"]);

    const nav = await screen.findByRole("navigation", { name: id.nav.label });

    expect(within(nav).getByRole("link", { name: id.nav.search })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: id.nav.map })).not.toHaveAttribute("aria-current");
  });

  it("toggles aria-expanded on the collapse button and hides the labels visually", async () => {
    const user = userEvent.setup();
    await renderSidebar(["analyst"]);
    const toggle = await screen.findByRole("button", { name: id.nav.collapse });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const label = screen.getByText(id.nav.search);
    expect(label).not.toHaveClass("sr-only");

    await user.click(toggle);

    const expand = screen.getByRole("button", { name: id.nav.expand });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(id.nav.search)).toHaveClass("sr-only");
    // Still reachable by name for screen readers and as a tooltip.
    expect(screen.getByRole("link", { name: id.nav.search })).toHaveAttribute(
      "title",
      id.nav.search,
    );
  });
});
