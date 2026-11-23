import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { LANGUAGE_OPTIONS, usePreferences } from "./preferences";

export function initI18n(): typeof i18n {
  if (i18n.isInitialized) return i18n;

  void i18n.use(initReactI18next).init({
    resources: { id: { common: id }, en: { common: en } },
    lng: usePreferences.getState().language,
    fallbackLng: "id",
    supportedLngs: [...LANGUAGE_OPTIONS],
    defaultNS: "common",
    ns: ["common"],
    // React escapes output; never use <Trans> with HTML (CLAUDE.md rule 9).
    interpolation: { escapeValue: false },
    initAsync: false,
  });

  usePreferences.subscribe((state, prev) => {
    if (state.language !== prev.language) void i18n.changeLanguage(state.language);
  });

  return i18n;
}
