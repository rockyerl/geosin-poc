import { create } from "zustand";

export interface TimeRangeFilter {
  afterMs: number;
  beforeMs: number;
}

export interface MapFocusPoint {
  lat: number;
  lon: number;
  zoom?: number;
}

export interface SelectionBusState {
  selectedEntityIds: string[];
  narrativeId: string | null;
  timeRange: TimeRangeFilter | null;
  focusPoint: MapFocusPoint | null;
  selectEntities: (ids: readonly string[]) => void;
  toggleEntity: (id: string) => void;
  setNarrative: (id: string | null) => void;
  setTimeRange: (range: TimeRangeFilter | null) => void;
  focusLocation: (point: MapFocusPoint | null) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  selectedEntityIds: [] as string[],
  narrativeId: null as string | null,
  timeRange: null as TimeRangeFilter | null,
  focusPoint: null as MapFocusPoint | null,
};

// Cross-view selection bus shared by Search, Map, Link Chart, and Timeline (docs/architecture.md).
export const useSelectionBus = create<SelectionBusState>((set) => ({
  ...INITIAL_STATE,
  selectEntities: (ids) =>
    set({
      selectedEntityIds: [...new Set(ids)].slice(0, 50),
    }),
  toggleEntity: (id) =>
    set((state) => {
      const exists = state.selectedEntityIds.includes(id);
      const next = exists
        ? state.selectedEntityIds.filter((item) => item !== id)
        : [...state.selectedEntityIds, id].slice(0, 50);
      return { selectedEntityIds: next };
    }),
  setNarrative: (narrativeId) => set({ narrativeId }),
  setTimeRange: (timeRange) => set({ timeRange }),
  focusLocation: (focusPoint) => set({ focusPoint }),
  reset: () => set({ ...INITIAL_STATE }),
}));
