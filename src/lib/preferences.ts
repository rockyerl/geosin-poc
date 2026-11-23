import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type ThemePreference = "system" | "light" | "dark";
export type Density = "compact" | "comfortable";
export type Language = "id" | "en";

// public/theme-init.js reads this key and shape before React loads; keep them in sync.
export const PREFERENCES_STORAGE_KEY = "geosint-preferences";

export const DEFAULT_PREFERENCES = {
  theme: "dark",
  density: "compact",
  language: "id",
} as const satisfies { theme: ThemePreference; density: Density; language: Language };

export interface PreferencesState {
  theme: ThemePreference;
  density: Density;
  language: Language;
  setTheme(theme: ThemePreference): void;
  setDensity(density: Density): void;
  setLanguage(language: Language): void;
}

// The only persisted store; holds UI preferences only, never tokens or case data (CLAUDE.md §3).
// Default persist version (0) keeps the stored shape {"state":{...},"version":0}.
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      setTheme: (theme) => set({ theme }),
      setDensity: (density) => set({ density }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ theme, density, language }) => ({ theme, density, language }),
    },
  ),
);

export function resolveTheme(theme: ThemePreference, prefersLight: boolean): "light" | "dark" {
  if (theme === "system") return prefersLight ? "light" : "dark";
  return theme;
}

const LIGHT_QUERY = "(prefers-color-scheme: light)";

export function applyTheme(theme: ThemePreference): void {
  const prefersLight = window.matchMedia(LIGHT_QUERY).matches;
  document.documentElement.classList.toggle("dark", resolveTheme(theme, prefersLight) === "dark");
}

export function applyLanguage(language: Language): void {
  document.documentElement.lang = language;
}

export function initPreferences(): () => void {
  const apply = (state: PreferencesState) => {
    applyTheme(state.theme);
    applyLanguage(state.language);
  };
  apply(usePreferences.getState());

  const unsubscribe = usePreferences.subscribe(apply);
  const media = window.matchMedia(LIGHT_QUERY);
  const onSystemChange = () => {
    const { theme } = usePreferences.getState();
    if (theme === "system") applyTheme(theme);
  };
  media.addEventListener("change", onSystemChange);

  return () => {
    unsubscribe();
    media.removeEventListener("change", onSystemChange);
  };
}
