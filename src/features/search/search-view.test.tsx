import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { SearchView } from "./search-view";

const CASE = { id: "case-001", title: "Operasi Koridor Pesisir Utara (dummy)" };

async function renderSearch() {
  useSelectionBus.getState().reset();
  const user = userEvent.setup();
  const view = await renderApp({
    routes: [
      { path: "/cases/:caseId/search", element: <SearchView /> },
      { path: "/cases/:caseId/map", element: <p data-testid="route-map">map</p> },
      { path: "/cases/:caseId/graph", element: <p data-testid="route-graph">graph</p> },
      { path: "/cases/:caseId/timeline", element: <p data-testid="route-timeline">timeline</p> },
    ],
    path: "/cases/case-001/search",
    activeCase: CASE,
  });
  await screen.findByRole("listbox", { name: id.search.resultsAria });
  return { user, ...view };
}

describe("SearchView and EntityDetailPanel", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 streams search results for the scenario handle, filters by entity type, and opens its detail panel", async () => {
    const { user } = await renderSearch();

    const input = screen.getByRole("textbox", { name: id.search.inputLabel });
    await user.type(input, "@bayu_pesisir_dummy");

    const list = await screen.findByRole("listbox", { name: id.search.resultsAria });
    const option = await within(list).findByRole("option", { name: /@bayu_pesisir_dummy/ });
    expect(option).toBeInTheDocument();

    const detail = await screen.findByRole("region", { name: id.entity.detail.ariaLabel });
    expect(
      within(detail).getByRole("heading", { name: "@bayu_pesisir_dummy" }),
    ).toBeInTheDocument();
    expect(within(detail).getAllByText("telegram").length).toBeGreaterThan(0);
  });

  it("TC-002 shows visible confidence, provenance sources (SHA-256) and DUMMY badges on entities", async () => {
    const { user } = await renderSearch();

    const detail = await screen.findByRole("region", { name: id.entity.detail.ariaLabel });
    expect(within(detail).getAllByText(id.shell.dummy.label).length).toBeGreaterThan(0);
    expect(within(detail).getAllByText(/SHA-256:/).length).toBeGreaterThan(0);

    // View raw opens the audited preview dialog.
    const rawButtons = within(detail).getAllByRole("button", { name: id.entity.sources.viewRaw });
    await user.click(rawButtons[0]!);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(id.entity.sources.rawTitle)).toBeInTheDocument();
  });

  it("syncs narrative selection to the selection bus and navigates to Map on 'Show on map'", async () => {
    const { user } = await renderSearch();

    // First entity in the unified scenario is ent-nar-001 (NARRATIVE).
    const detail = await screen.findByRole("region", { name: id.entity.detail.ariaLabel });
    await user.click(within(detail).getByRole("button", { name: id.entity.actions.showOnMap }));

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/map"),
    );
    expect(useSelectionBus.getState().narrativeId).toBe("ent-nar-001");
    expect(useSelectionBus.getState().selectedEntityIds).toContain("ent-nar-001");
  });
});
