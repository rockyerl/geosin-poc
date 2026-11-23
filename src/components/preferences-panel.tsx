import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  type Density,
  type Language,
  type ThemePreference,
  usePreferences,
} from "@/lib/preferences";

const THEMES: ThemePreference[] = ["system", "light", "dark"];
const DENSITIES: Density[] = ["compact", "comfortable"];
const LANGUAGES: Language[] = ["id", "en"];

export function PreferencesPanel() {
  const { t } = useTranslation();
  const titleId = useId();
  const themeId = useId();
  const densityId = useId();
  const languageId = useId();
  const theme = usePreferences((s) => s.theme);
  const density = usePreferences((s) => s.density);
  const language = usePreferences((s) => s.language);
  const setTheme = usePreferences((s) => s.setTheme);
  const setDensity = usePreferences((s) => s.setDensity);
  const setLanguage = usePreferences((s) => s.setLanguage);

  return (
    <section aria-labelledby={titleId} className="grid gap-4">
      <h2 id={titleId} className="text-base font-semibold">
        {t("preferences.title")}
      </h2>

      <div className="grid gap-1">
        <label htmlFor={themeId} className="text-xs font-medium text-muted-foreground">
          {t("preferences.theme.label")}
        </label>
        <select
          id={themeId}
          value={theme}
          onChange={(e) => setTheme(e.target.value as ThemePreference)}
          className="h-10 rounded-sm border border-input bg-background px-3 text-sm text-foreground hover:border-muted-foreground"
        >
          {THEMES.map((value) => (
            <option key={value} value={value}>
              {t(`preferences.theme.${value}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1">
        <label htmlFor={densityId} className="text-xs font-medium text-muted-foreground">
          {t("preferences.density.label")}
        </label>
        <select
          id={densityId}
          value={density}
          onChange={(e) => setDensity(e.target.value as Density)}
          className="h-10 rounded-sm border border-input bg-background px-3 text-sm text-foreground hover:border-muted-foreground"
        >
          {DENSITIES.map((value) => (
            <option key={value} value={value}>
              {t(`preferences.density.${value}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1">
        <label htmlFor={languageId} className="text-xs font-medium text-muted-foreground">
          {t("preferences.language.label")}
        </label>
        <select
          id={languageId}
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          className="h-10 rounded-sm border border-input bg-background px-3 text-sm text-foreground hover:border-muted-foreground"
        >
          {LANGUAGES.map((value) => (
            <option key={value} value={value}>
              {t(`languageNames.${value}`)}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
