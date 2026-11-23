import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { matchMediaListenerCount, setPrefersLight } from "@/test/match-media";
import {
  applyTheme,
  DEFAULT_PREFERENCES,
  initPreferences,
  PREFERENCES_STORAGE_KEY,
  resolveTheme,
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
