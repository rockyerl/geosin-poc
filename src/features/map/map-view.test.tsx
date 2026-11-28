import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { FIXTURE_BASE_MS } from "@/mocks/fixtures/build";
import { renderApp } from "@/test/render-app";
import { MapView } from "./map-view";

const CASE = { id: "case-001", title: "Operasi Koridor Pesisir Utara (dummy)" };

async function renderMap() {
  const user = userEvent.setup();
  const view = await renderApp({
    routes: [
      { path: "/cases/:caseId/map", element: <MapView /> },
      { path: "/cases/:caseId/graph", element: <p data-testid="route-graph">graph</p> },
      { path: "/cases/:caseId/timeline", element: <p data-testid="route-timeline">timeline</p> },
    ],
    path: "/cases/case-001/map",
    activeCase: CASE,
  });
  await screen.findByTestId("geosint-map-canvas");
  return { user, ...view };
}

describe("MapView (Specs 004/01 and 004/02)", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 renders the offline basemap with OpenStreetMap attribution and hides low-confidence locations by default", async () => {
    const { user } = await renderMap();

    expect(screen.getByText(/OpenStreetMap contributors/)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByTestId("high-confidence-location").length).toBeGreaterThan(0),
    );
    expect(screen.queryByTestId("low-confidence-location")).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: id.map.lowConfidenceToggle }));
    expect(await screen.findByTestId("low-confidence-location")).toBeInTheDocument();
  });

  it("TC-002 switches satellite scene dates, spectral presets (NDVI/NDBI), and Before/After swipe compare", async () => {
    const { user } = await renderMap();

    const satLayer = await screen.findByTestId("satellite-layer");
    expect(satLayer).toHaveAttribute("data-preset", "1");

    await user.click(screen.getByRole("button", { name: "NDVI" }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-preset", "2");

    const dateSlider = screen.getByRole("slider", { name: id.map.sceneDate });
    fireEvent.change(dateSlider, { target: { value: "0" } });
    expect(await screen.findByText("2026-09-12")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: id.map.compareToggle }));
    expect(await screen.findByTestId("swipe-divider")).toBeInTheDocument();
  });

  it("TC-003 runs DetectChange via JobService and renders satellite land-change polygons", async () => {
    const { user } = await renderMap();

    expect(screen.queryAllByTestId("change-polygon")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: id.map.detectChange }));

    await waitFor(() =>
      expect(screen.getAllByTestId("change-polygon").length).toBeGreaterThanOrEqual(3),
    );
  });

  it("TC-004 updates the H3 narrative concentration heatmap and legend when switching narratives", async () => {
    const { user } = await renderMap();

    await waitFor(() => expect(screen.getAllByTestId("h3-cell").length).toBeGreaterThan(0));
    const initialLegend = screen.getByTestId("heatmap-legend").textContent;

    const select = await screen.findByRole("combobox", { name: id.map.narrativeLabel });
    await user.selectOptions(select, "ent-nar-002");

    await waitFor(() =>
      expect(screen.getByTestId("heatmap-legend").textContent).not.toBe(initialLegend),
    );
  });

  it("TC-005 filters map layers when a timeline brush sets timeRange on the selection bus", async () => {
    await renderMap();
    await waitFor(() => expect(screen.getAllByTestId("h3-cell").length).toBeGreaterThan(0));
    const fullLegend = screen.getByTestId("heatmap-legend").textContent;

    useSelectionBus.getState().setTimeRange({
      afterMs: FIXTURE_BASE_MS + 35 * 3_600_000,
      beforeMs: FIXTURE_BASE_MS + 37 * 3_600_000,
    });

    expect(await screen.findByTestId("active-time-filter")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("heatmap-legend").textContent).not.toBe(fullLegend),
    );
  });

  it("TC-006 ranks the planted corridor logistics blockade event in the top 3 correlations", async () => {
    await renderMap();

    const panel = await screen.findByRole("complementary", { name: id.map.correlationAria });
    await waitFor(() =>
      expect(
        within(panel).getByText(/#1 · Blokade Akses Logistik Dermaga Utara \(dummy\)/),
      ).toBeInTheDocument(),
    );
  });
});
