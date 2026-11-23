import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { initI18n } from "./i18n";
import { DEFAULT_PREFERENCES, usePreferences } from "./preferences";

interface Tree {
  [key: string]: string | Tree;
}

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") result[path] = value;
    else Object.assign(result, flatten(value, path));
  }
  return result;
}

const flatId = flatten(id);
const flatEn = flatten(en);

// Identical in both languages on purpose: proper nouns, endonyms, the platform DUMMY badge,
// pure formats, and Indonesian loanwords that are spelled the same (Audit, Supervisor, …).
const SAME_ON_PURPOSE = new Set([
  "app.name",
  "shell.dummy.label",
  "cases.purpose.count",
  "nav.audit",
  "views.audit.title",
  "roles.supervisor",
  "roles.auditor",
  "roles.admin",
]);
const isSameOnPurpose = (key: string) =>
  SAME_ON_PURPOSE.has(key) || key.startsWith("languageNames.");

describe("locale files", () => {
  it("have identical key sets in id and en", () => {
    expect(Object.keys(flatId).sort()).toEqual(Object.keys(flatEn).sort());
  });

  it("have no empty values", () => {
    const empty = [...Object.entries(flatId), ...Object.entries(flatEn)]
      .filter(([, value]) => value.trim() === "")
      .map(([key]) => key);

    expect(empty).toEqual([]);
  });

  it("translate every value except proper nouns and language names", () => {
    const untranslated = Object.keys(flatEn).filter(
      (key) => !isSameOnPurpose(key) && flatEn[key] === flatId[key],
    );

    expect(untranslated).toEqual([]);
  });
});

describe("initI18n", () => {
  beforeEach(() => {
    usePreferences.setState({ ...DEFAULT_PREFERENCES });
  });

  it("starts in the stored language, Indonesian by default", () => {
    const i18n = initI18n();

    expect(i18n.language).toBe("id");
    expect(i18n.t("preferences.theme.label")).toBe(id.preferences.theme.label);
  });

  it("follows the language preference after setLanguage", async () => {
    const i18n = initI18n();

    usePreferences.getState().setLanguage("en");

    await vi.waitFor(() => expect(i18n.language).toBe("en"));
    expect(i18n.t("preferences.theme.label")).toBe(en.preferences.theme.label);
  });

  it("is idempotent when called twice", () => {
    expect(initI18n()).toBe(initI18n());
  });
});
