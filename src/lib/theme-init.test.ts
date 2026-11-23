import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { setPrefersLight } from "@/test/match-media";
import {
  DEFAULT_PREFERENCES,
  DENSITY_OPTIONS,
  LANGUAGE_OPTIONS,
  PREFERENCES_STORAGE_KEY,
  THEME_OPTIONS,
  usePreferences,
} from "./preferences";

// Resolved from the project root (Vitest's cwd): under jsdom, import.meta.url is not a file: URL.
const source = readFileSync(resolve(process.cwd(), "public/theme-init.js"), "utf8");
const root = document.documentElement;

function runThemeInit(): void {
  new Function(source)();
}

function seed(state: Record<string, unknown>): void {
  localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ state, version: 0 }));
}

beforeEach(() => {
  usePreferences.setState({ ...DEFAULT_PREFERENCES });
  localStorage.clear();
});

describe("public/theme-init.js", () => {
  it("keeps the dark default when nothing is stored", () => {
    runThemeInit();

    expect(root).toHaveClass("dark");
    expect(root).toHaveAttribute("lang", "id");
  });

  it("removes dark when the stored theme is light", () => {
    seed({ theme: "light" });

    runThemeInit();

    expect(root).not.toHaveClass("dark");
  });

  it("removes dark when the theme is system and the system prefers light", () => {
    seed({ theme: "system" });
    setPrefersLight(true);

    runThemeInit();

    expect(root).not.toHaveClass("dark");
  });

  it("keeps dark when the theme is system and the system prefers dark", () => {
    seed({ theme: "system" });
    setPrefersLight(false);

    runThemeInit();

    expect(root).toHaveClass("dark");
  });

  it("keeps dark when the stored value is invalid JSON", () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, "{not json");

    runThemeInit();

    expect(root).toHaveClass("dark");
  });

  it("keeps dark when the stored value has no state", () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ version: 0 }));

    runThemeInit();

    expect(root).toHaveClass("dark");
  });

  it("sets the document language from the stored language", () => {
    seed({ theme: "dark", language: "en" });

    runThemeInit();

    expect(root).toHaveAttribute("lang", "en");
  });

  it("ignores a stored language that is not supported", () => {
    seed({ language: "xx" });

    runThemeInit();

    expect(root).toHaveAttribute("lang", "id");
  });

  it("sets data-density from a stored comfortable density", () => {
    seed({ density: "comfortable" });

    runThemeInit();

    expect(root.dataset.density).toBe("comfortable");
  });

  it("ignores a stored density that is not supported", () => {
    seed({ density: "huge" });

    runThemeInit();

    expect(root.dataset.density).toBe("compact");
  });

  it("honours a theme written by the preferences store", () => {
    usePreferences.getState().setTheme("light");
    usePreferences.getState().setLanguage("en");

    runThemeInit();

    expect(root).not.toHaveClass("dark");
    expect(root).toHaveAttribute("lang", "en");
  });
});

// theme-init.js runs before the bundle, so it repeats the option literals; these tests keep the
// copies equal to the lists in preferences.ts.
describe("public/theme-init.js literals", () => {
  function literals(key: "theme" | "density" | "language"): string[] {
    const pattern = new RegExp(`state\\.${key} === "(\\w+)"`, "g");
    return [...source.matchAll(pattern)].map((match) => match[1] as string);
  }

  it("lists exactly the density options", () => {
    expect(literals("density").sort()).toEqual([...DENSITY_OPTIONS].sort());
  });

  it("lists exactly the language options", () => {
    expect(literals("language").sort()).toEqual([...LANGUAGE_OPTIONS].sort());
  });

  it("only names theme options, and checks at least one", () => {
    const found = literals("theme");

    expect(found.length).toBeGreaterThan(0);
    for (const literal of found) expect(THEME_OPTIONS).toContain(literal);
  });
});
