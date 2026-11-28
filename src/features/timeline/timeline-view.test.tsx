import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { TimelineView } from "./timeline-view";
import { shiftHourOfWeekHistogram } from "./timezone-grid";

const CASE = { id: "case-001", title: "Operasi Koridor Pesisir Utara (dummy)" };

async function renderTimeline() {
  const user = userEvent.setup();
  const view = await renderApp({
    routes: [
      { path: "/cases/:caseId/timeline", element: <TimelineView /> },
      {
        path: "/cases/:caseId/entity/:entityId",
        element: <p data-testid="route-entity">entity</p>,
      },
    ],
    path: "/cases/case-001/timeline",
    activeCase: CASE,
  });
  await screen.findByRole("region", { name: id.timeline.lanesAria });
  return { user, ...view };
}

describe("TimelineView (Spec 005/01)", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 highlights overlapping activity windows across coordinated scenario accounts", async () => {
    await renderTimeline();

    await waitFor(() => expect(screen.getAllByTestId("overlap-bucket").length).toBeGreaterThan(0));
  });

  it("TC-002 shifts the 7x24 hour-of-week grid by +7 hours when toggling between UTC and WIB", async () => {
    const utc = Array.from({ length: 168 }, (_, i) => (i === 13 ? 9 : 0));
    const wib = shiftHourOfWeekHistogram(utc, "WIB");
    expect(wib[20]).toBe(9);
    expect(wib[13]).toBe(0);

    const { user } = await renderTimeline();
    const grid = await screen.findByTestId("hour-of-week-grid");
    expect(grid).toHaveAttribute("data-timezone", "WIB");

    await user.click(screen.getByRole("button", { name: "UTC" }));
    expect(await screen.findByTestId("hour-of-week-grid")).toHaveAttribute("data-timezone", "UTC");
  });

  it("TC-003 updates the selection-bus timeRange within 300 ms when brushing time", async () => {
    await renderTimeline();

    const startSlider = screen.getByRole("slider", { name: id.timeline.brushStart });
    const t0 = performance.now();
    fireEvent.change(startSlider, { target: { value: "12" } });

    await waitFor(() => expect(useSelectionBus.getState().timeRange).not.toBeNull(), {
      timeout: 300,
    });
    expect(performance.now() - t0).toBeLessThan(300);
  });

  it("TC-004 opens the underlying bucket event list when clicking an activity bucket", async () => {
    const { user } = await renderTimeline();

    const buckets = await screen.findAllByTestId("overlap-bucket");
    await user.click(buckets[0]!);

    const panel = await screen.findByRole("region", { name: id.timeline.bucketEventsAria });
    expect(within(panel).getAllByText(/Aktivitas penyebaran narasi/).length).toBeGreaterThan(0);
  });
});
