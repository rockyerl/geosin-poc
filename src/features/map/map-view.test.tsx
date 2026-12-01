import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { FIXTURE_BASE_MS } from "@/mocks/fixtures/build";
import { renderApp } from "@/test/render-app";
import { MapView } from "./map-view";

const CASE = { id: "case-001", title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)" };

async function renderMap() {
  const user = userEvent.setup();
  const view = await renderApp({
    routes: [
      { path: "/cases/:caseId/map", element: <MapView /> },
      { path: "/cases/:caseId/graph", element: <p data-testid="route-graph">graph</p> },
      { path: "/cases/:caseId/timeline", element: <p data-testid="route-timeline">timeline</p> },
      {
        path: "/cases/:caseId/entity/:entityId",
        element: <p data-testid="route-entity">entity</p>,
      },
    ],
    path: "/cases/case-001/map",
    activeCase: CASE,
  });
  await screen.findByTestId("geosint-map-canvas");
  return { user, ...view };
}

describe("MapView (Specs 004 & 007 — 7-Layer Tactical COP)", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 renders the OSM basemap with attribution and hides low-confidence locations by default", async () => {
    const { user } = await renderMap();

    expect(screen.getByTestId("geosint-map-canvas").parentElement).toHaveAttribute(
      "data-basemap-provider",
      "openstreetmap",
    );
    expect(screen.getByText(/OpenStreetMap contributors/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /OpenStreetMap contributors/ })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );
    await waitFor(() =>
      expect(screen.getAllByTestId("high-confidence-location").length).toBeGreaterThan(0),
    );
    expect(screen.queryByTestId("low-confidence-location")).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: id.map.lowConfidenceToggle }));
    expect(await screen.findByTestId("low-confidence-location")).toBeInTheDocument();
  });

  it("TC-702 switches Layer 1 sensor modes (Optical, SAR, UAV, SWIR/TIR), spectral presets, and Before/After swipe", async () => {
    const { user } = await renderMap();

    const satLayer = await screen.findByTestId("satellite-layer");
    expect(satLayer).toHaveAttribute("data-sensor", "optical");
    expect(satLayer).toHaveAttribute("data-preset", "1");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/after-true-color.png");

    await user.click(screen.getByRole("button", { name: id.map.sensors.sar }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-sensor", "sar");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/sar-all-weather.png");

    await user.click(screen.getByRole("button", { name: id.map.sensors.uav }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-sensor", "uav");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/uav-orthophoto.png");

    await user.click(screen.getByRole("button", { name: id.map.sensors.thermal }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-sensor", "thermal");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/thermal-swir-tir.png");

    await user.click(screen.getByRole("button", { name: id.map.sensors.optical }));
    await user.click(screen.getByRole("button", { name: "NDVI" }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-preset", "2");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/after-ndvi.png");

    await user.click(screen.getByRole("button", { name: "NDBI" }));
    expect(await screen.findByTestId("satellite-layer")).toHaveAttribute("data-preset", "3");
    expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/after-ndbi.png");

    await user.click(screen.getByRole("button", { name: "True Color" }));
    const dateSlider = screen.getByRole("slider", { name: id.map.sceneDate });
    fireEvent.change(dateSlider, { target: { value: "0" } });
    expect(await screen.findByText("2026-09-12")).toBeInTheDocument();
    await waitFor(() =>
      expect(satLayer).toHaveAttribute(
        "data-raster-href",
        "/assets/satellite/before-true-color.png",
      ),
    );

    fireEvent.change(dateSlider, { target: { value: "1" } });
    expect(await screen.findByText("2026-10-08")).toBeInTheDocument();
    await waitFor(() =>
      expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/sar-all-weather.png"),
    );

    fireEvent.change(dateSlider, { target: { value: "2" } });
    expect(await screen.findByText("2026-10-24")).toBeInTheDocument();
    await waitFor(() =>
      expect(satLayer).toHaveAttribute("data-raster-href", "/assets/satellite/uav-orthophoto.png"),
    );

    await user.click(screen.getByRole("checkbox", { name: id.map.compareToggle }));
    expect(await screen.findByTestId("swipe-divider")).toBeInTheDocument();
  });

  it("TC-003 runs DetectChange via JobService and renders change & anomaly polygons", async () => {
    const { user } = await renderMap();

    expect(screen.queryAllByTestId("change-polygon")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: id.map.detectChange }));

    await waitFor(() =>
      expect(screen.getAllByTestId("change-polygon").length).toBeGreaterThanOrEqual(3),
    );
  });

  it("TC-704 & TC-705 activates all 22 sub-layers across L1..L7, inspects BTS/BFT/Obvitnas features, and opens Terrain & METOC readiness", async () => {
    const { user } = await renderMap();

    await user.click(screen.getByRole("button", { name: id.map.presetAllLayers }));
    expect(screen.getByTestId("active-sublayer-count")).toHaveTextContent("22/22");
    expect(screen.getByTestId("dem-elevation-layer")).toBeInTheDocument();
    expect(screen.getByTestId("viewshed-cone")).toBeInTheDocument();
    expect(screen.getAllByTestId("bts-azimuth-cone").length).toBeGreaterThan(0);

    // Click BTS-881 marker to open tactical attribute inspector.
    await user.click(screen.getByTestId("tactical-pt-pt-bts-east"));
    const inspector = await screen.findByTestId("tactical-feature-inspector");
    expect(within(inspector).getByText(/LAC 402/)).toBeInTheDocument();

    // Switch right dock to Terrain (LOS/CCM) & METOC panel.
    await user.click(screen.getByRole("tab", { name: id.map.tabTerrainMetoc }));
    const metocPanel = await screen.findByTestId("terrain-metoc-panel");
    expect(within(metocPanel).getByText(/% LOS/)).toBeInTheDocument();
    expect(within(metocPanel).getByText(id.map.metoc.panelTitle)).toBeInTheDocument();
  });

  it("TC-004 updates the H3 tactical threat heatmap when switching operational sectors", async () => {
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

  it("TC-006 ranks the planted coastal pipeline sabotage incident in the top 3 correlations", async () => {
    await renderMap();

    const panel = await screen.findByRole("complementary", { name: id.map.correlationAria });
    await waitFor(() =>
      expect(
        within(panel).getByText(/#1 · Kontak Taktis & Sabotase Pipa BBM Pantai Timur \(dummy\)/),
      ).toBeInTheDocument(),
    );
  });
});
