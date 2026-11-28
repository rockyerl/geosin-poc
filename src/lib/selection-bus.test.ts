import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionBus } from "./selection-bus";

describe("useSelectionBus", () => {
  beforeEach(() => {
    useSelectionBus.getState().reset();
  });

  it("deduplicates selected entity IDs and caps selection at 50 entities", () => {
    const ids = Array.from({ length: 55 }, (_, i) => `ent-${i}`);
    useSelectionBus.getState().selectEntities(["ent-0", ...ids]);

    const selected = useSelectionBus.getState().selectedEntityIds;
    expect(selected).toHaveLength(50);
    expect(selected[0]).toBe("ent-0");
  });

  it("toggles an entity in and out of the selection", () => {
    useSelectionBus.getState().toggleEntity("ent-a");
    expect(useSelectionBus.getState().selectedEntityIds).toEqual(["ent-a"]);

    useSelectionBus.getState().toggleEntity("ent-a");
    expect(useSelectionBus.getState().selectedEntityIds).toEqual([]);
  });

  it("stores narrative, timeRange and focusPoint and clears them on reset", () => {
    useSelectionBus.getState().setNarrative("ent-nar-001");
    useSelectionBus.getState().setTimeRange({ afterMs: 1000, beforeMs: 5000 });
    useSelectionBus.getState().focusLocation({ lat: -6.245, lon: 107.905, zoom: 12 });

    expect(useSelectionBus.getState()).toMatchObject({
      narrativeId: "ent-nar-001",
      timeRange: { afterMs: 1000, beforeMs: 5000 },
      focusPoint: { lat: -6.245, lon: 107.905, zoom: 12 },
    });

    useSelectionBus.getState().reset();
    expect(useSelectionBus.getState()).toMatchObject({
      selectedEntityIds: [],
      narrativeId: null,
      timeRange: null,
      focusPoint: null,
    });
  });
});
