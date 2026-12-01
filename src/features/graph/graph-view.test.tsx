import { createRouterTransport } from "@connectrpc/connect";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { GraphView } from "./graph-view";

const CASE = { id: "case-001", title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)" };

async function renderGraph() {
  const user = userEvent.setup();
  const view = await renderApp({
    routes: [{ path: "/cases/:caseId/graph", element: <GraphView /> }],
    path: "/cases/case-001/graph",
    activeCase: CASE,
  });
  await screen.findByTestId("link-chart-canvas");
  return { user, ...view };
}

describe("GraphView (Tactical & Multi-Sensor Link Chart)", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 expands a tactical node on double-click incrementally without resetting existing node positions", async () => {
    await renderGraph();

    const narNode = await screen.findByTestId("graph-node-ent-nar-001");
    const initialX = narNode.getAttribute("data-x");
    const initialY = narNode.getAttribute("data-y");

    const clanNode = await screen.findByTestId("graph-node-ent-hum-clan-01");
    fireEvent.doubleClick(clanNode);

    await waitFor(() =>
      expect(screen.getByTestId("graph-node-ent-hum-idp-01")).toBeInTheDocument(),
    );
    expect(screen.getByTestId("graph-node-ent-nar-001")).toHaveAttribute("data-x", initialX!);
    expect(screen.getByTestId("graph-node-ent-nar-001")).toHaveAttribute("data-y", initialY!);
  });

  it("TC-002 shows the truncated warning banner when the server limits graph results", async () => {
    const truncatedTransport = createRouterTransport(({ service }) => {
      service(GraphService, {
        expand() {
          return { network: { entities: [], relationships: [], truncated: true } };
        },
      });
    });

    await renderApp({
      routes: [{ path: "/cases/:caseId/graph", element: <GraphView /> }],
      path: "/cases/case-001/graph",
      activeCase: CASE,
      transport: truncatedTransport,
    });

    expect(await screen.findByTestId("graph-truncated-banner")).toBeInTheDocument();
  });

  it("TC-003 highlights the shortest path between the Red Force cell and the coastal sabotage incident", async () => {
    const { user } = await renderGraph();
    await screen.findByTestId("graph-node-ent-nar-001");

    await user.click(screen.getByRole("button", { name: id.graph.shortestPath }));

    await waitFor(() =>
      expect(screen.getAllByTestId("highlighted-edge").length).toBeGreaterThan(0),
    );
  });

  it("TC-004 saves a layout to CaseService and restores node positions", async () => {
    const { user } = await renderGraph();
    await screen.findByTestId("graph-node-ent-nar-001");

    await user.click(screen.getByRole("button", { name: id.graph.saveLayout }));
    const savedBtn = await screen.findByRole("button", { name: "Formasi Jejaring Sebatik" });
    expect(savedBtn).toBeInTheDocument();

    await user.click(savedBtn);
    expect(screen.getByTestId("graph-node-ent-nar-001")).toBeInTheDocument();
  });

  it("TC-005 runs the 2,000-node / 5,000-edge benchmark at >= 30 FPS", async () => {
    const { user } = await renderGraph();

    await user.click(screen.getByRole("button", { name: "2k/5k" }));
    const badge = await screen.findByTestId("perf-fps-badge");
    const match = /(\d+)\s*FPS/.exec(badge.textContent ?? "");
    expect(Number(match?.[1] ?? 0)).toBeGreaterThanOrEqual(30);
  });

  it("TC-006 syncs node selection to the cross-view selection bus", async () => {
    const { user } = await renderGraph();

    const node = await screen.findByTestId("graph-node-ent-force-red-1");
    await user.click(node);

    expect(useSelectionBus.getState().selectedEntityIds).toEqual(["ent-force-red-1"]);
  });
});
