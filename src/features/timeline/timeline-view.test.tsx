import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "@/lib/selection-bus";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { TimelineView } from "./timeline-view";
import { shiftHourOfWeekHistogram } from "./timezone-grid";

const CASE = { id: "case-001", title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)" };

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

describe("TimelineView (Multi-Sensor Correlation & METOC Matrix)", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("TC-001 highlights overlapping multi-sensor detection windows across pinned operational elements", async () => {
    await renderTimeline();

    await waitFor(() => expect(screen.getAllByTestId("overlap-bucket").length).toBeGreaterThan(0));
  });

  it("TC-707 renders the 48-hour METOC operational window matrix and shifts timezones between WIB, WITA and UTC", async () => {
    const utc = Array.from({ length: 168 }, (_, i) => (i === 13 ? 9 : 0));
    const wib = shiftHourOfWeekHistogram(utc, "WIB");
    expect(wib[20]).toBe(9);

    const { user } = await renderTimeline();
    const matrix = await screen.findByTestId("metoc-window-matrix");
    expect(matrix).toHaveAttribute("data-timezone", "WIB");
    expect(within(matrix).getByText("H1 07:00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "UTC" }));
    const utcMatrix = await screen.findByTestId("metoc-window-matrix");
    expect(utcMatrix).toHaveAttribute("data-timezone", "UTC");
    expect(within(utcMatrix).getByText("H1 00:00")).toBeInTheDocument();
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

  it("TC-004 opens the underlying sensor detection list when clicking an activity bucket", async () => {
    const { user } = await renderTimeline();

    const buckets = await screen.findAllByTestId("overlap-bucket");
    await user.click(buckets[0]!);

    const panel = await screen.findByRole("region", { name: id.timeline.bucketEventsAria });
    expect(within(panel).getAllByText(/\(dummy\)/).length).toBeGreaterThan(0);
  });
});
