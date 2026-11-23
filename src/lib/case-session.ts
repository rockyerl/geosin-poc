import { create } from "zustand";
import type { ActiveContext } from "./interceptors";

export const PURPOSE_MAX = 500;
export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 2000;

interface CaseSessionState {
  caseId: string | null;
  caseTitle: string | null;
  purpose: string | null;
  open(c: { id: string; title: string }, purpose: string): void;
  setPurpose(purpose: string): void;
  clear(): void;
}

// Not persisted: a reload returns to the picker, so a stale case or purpose never carries over.
export const useCaseSession = create<CaseSessionState>()((set) => ({
  caseId: null,
  caseTitle: null,
  purpose: null,
  open: (c, purpose) => set({ caseId: c.id, caseTitle: c.title, purpose }),
  setPurpose: (purpose) => set({ purpose }),
  clear: () => set({ caseId: null, caseTitle: null, purpose: null }),
}));

export function getActiveContext(): ActiveContext | null {
  const { caseId, purpose } = useCaseSession.getState();
  return caseId && purpose ? { caseId, purpose } : null;
}
