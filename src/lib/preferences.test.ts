import { render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesPanel } from "@/components/preferences-panel";
import id from "@/locales/id/common.json";
import { matchMediaListenerCount, setPrefersLight } from "@/test/match-media";
import { initI18n } from "./i18n";
import {
  applyDensity,
  applyTheme,
  DEFAULT_PREFERENCES,
  DENSITY_OPTIONS,
  initPreferences,
  LANGUAGE_OPTIONS,
  PREFERENCES_STORAGE_KEY,
  resolveTheme,
  THEME_OPTIONS,
  type ThemePreference,
  usePreferences,
} from "./preferences";

const root = document.documentElement;

beforeEach(() => {
  usePreferences.setState({ ...DEFAULT_PREFERENCES });
  localStorage.clear();
});

describe("defaults", () => {
  it("starts dark, compact and Indonesian", () => {
    const { theme, density, language } = usePreferences.getState();

    expect({ theme, density, language }).toEqual({
      theme: "dark",
      density: "compact",
      language: "id",
    });
  });
});

describe("resolveTheme", () => {
  it.each<[ThemePreference, boolean, "light" | "dark"]>([
    ["system", true, "light"],
    ["system", false, "dark"],
    ["light", true, "light"],
    ["light", false, "light"],
    ["dark", true, "dark"],
    ["dark", false, "dark"],
  ])("resolves %s with prefersLight=%s to %s", (theme, prefersLight, expected) => {
    expect(resolveTheme(theme, prefersLight)).toBe(expected);
  });
});

describe("applyTheme", () => {
  it("removes the dark class for light", () => {
    applyTheme("light");

    expect(root).not.toHaveClass("dark");
  });

  it("adds the dark class for dark", () => {
    root.classList.remove("dark");

    applyTheme("dark");

    expect(root).toHaveClass("dark");
  });
});

describe("persistence", () => {
  it("stores the chosen theme under geosint-preferences in the shape theme-init.js reads", () => {
    usePreferences.getState().setTheme("light");

    const stored = JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? "null");
    expect(PREFERENCES_STORAGE_KEY).toBe("geosint-preferences");
    expect(stored).toEqual({
      state: { theme: "light", density: "compact", language: "id" },
      version: 0,
    });
  });

  it("does not persist the action functions", () => {
    usePreferences.getState().setDensity("comfortable");

    const stored = JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? "null");
    expect(Object.keys(stored.state).sort()).toEqual(["density", "language", "theme"]);
  });
});

describe("initPreferences", () => {
  let stop: (() => void) | undefined;

  afterEach(() => {
    stop?.();
    stop = undefined;
  });

  it("applies the stored theme and language immediately", () => {
    usePreferences.setState({ theme: "light", language: "en" });

    stop = initPreferences();

    expect(root).not.toHaveClass("dark");
    expect(root).toHaveAttribute("lang", "en");
  });

  it("applies the theme and language when they change", () => {
    stop = initPreferences();

    usePreferences.getState().setTheme("light");
    usePreferences.getState().setLanguage("en");

    expect(root).not.toHaveClass("dark");
    expect(root).toHaveAttribute("lang", "en");
  });

  it("ignores system colour-scheme changes while the theme is explicit", () => {
    stop = initPreferences();

    setPrefersLight(true);

    expect(root).toHaveClass("dark");
  });

  it("follows system colour-scheme changes while the theme is system", () => {
    stop = initPreferences();
    usePreferences.getState().setTheme("system");

    setPrefersLight(true);
    expect(root).not.toHaveClass("dark");

    setPrefersLight(false);
    expect(root).toHaveClass("dark");
  });

  it("stops applying changes and listening after cleanup", () => {
    stop = initPreferences();
    expect(matchMediaListenerCount()).toBe(1);

    stop();
    stop = undefined;
    usePreferences.getState().setTheme("light");
    usePreferences.getState().setLanguage("en");

    expect(matchMediaListenerCount()).toBe(0);
    expect(root).toHaveClass("dark");
    expect(root).toHaveAttribute("lang", "id");
  });
});

describe("density", () => {
  let stop: (() => void) | undefined;

  afterEach(() => {
    stop?.();
    stop = undefined;
  });

  it("applyDensity writes data-density on the root element", () => {
    applyDensity("comfortable");

    expect(root.dataset.density).toBe("comfortable");
  });

  it("initPreferences applies the stored density immediately", () => {
    usePreferences.setState({ density: "comfortable" });

    stop = initPreferences();

    expect(root.dataset.density).toBe("comfortable");
  });

  it("initPreferences updates data-density when the density changes", () => {
    stop = initPreferences();
    expect(root.dataset.density).toBe("compact");

    usePreferences.getState().setDensity("comfortable");
    expect(root.dataset.density).toBe("comfortable");

    usePreferences.getState().setDensity("compact");
    expect(root.dataset.density).toBe("compact");
  });

  it("stops updating data-density after cleanup", () => {
    stop = initPreferences();

    stop();
    stop = undefined;
    usePreferences.getState().setDensity("comfortable");

    expect(root.dataset.density).toBe("compact");
  });
});

describe("option lists", () => {
  const i18n = initI18n();

  beforeEach(async () => {
    await vi.waitFor(() => expect(i18n.language).toBe("id"));
  });

  function renderedValues(label: string): string[] {
    const select = screen.getByRole("combobox", { name: label });
    return within(select)
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);
  }

  it("match the values the preferences panel renders for each select", () => {
    render(createElement(PreferencesPanel));

    expect(renderedValues(id.preferences.theme.label)).toEqual([...THEME_OPTIONS]);
    expect(renderedValues(id.preferences.density.label)).toEqual([...DENSITY_OPTIONS]);
    expect(renderedValues(id.preferences.language.label)).toEqual([...LANGUAGE_OPTIONS]);
  });

  it("include the defaults", () => {
    expect(THEME_OPTIONS).toContain(DEFAULT_PREFERENCES.theme);
    expect(DENSITY_OPTIONS).toContain(DEFAULT_PREFERENCES.density);
    expect(LANGUAGE_OPTIONS).toContain(DEFAULT_PREFERENCES.language);
  });
});
