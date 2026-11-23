// Runs before first paint so the persisted theme/language apply without a flash (FR-007).
// External classic script, not inline, so the CSP needs no 'unsafe-inline'.
// Storage key and shape must match "@/lib/preferences" (covered by a unit test).
// Its literals must match THEME_OPTIONS, DENSITY_OPTIONS and LANGUAGE_OPTIONS; a test guards this.
(() => {
  try {
    const raw = window.localStorage.getItem("geosint-preferences");
    if (!raw) return;
    const state = JSON.parse(raw).state;
    if (!state) return;
    const root = document.documentElement;
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    if (state.theme === "light" || (state.theme === "system" && prefersLight)) {
      root.classList.remove("dark");
    }
    if (state.language === "id" || state.language === "en") {
      root.lang = state.language;
    }
    if (state.density === "compact" || state.density === "comfortable") {
      root.dataset.density = state.density;
    }
  } catch {
    // Any error keeps the dark default.
  }
})();
