import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Select } from "@/components/ui/select";
import {
  DENSITY_OPTIONS,
  LANGUAGE_OPTIONS,
  THEME_OPTIONS,
  usePreferences,
} from "@/lib/preferences";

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
        <Select
          id={themeId}
          value={theme}
          onValueChange={setTheme}
          options={THEME_OPTIONS.map((value) => ({
            value,
            label: t(`preferences.theme.${value}`),
          }))}
        />
      </div>

      <div className="grid gap-1">
        <label htmlFor={densityId} className="text-xs font-medium text-muted-foreground">
          {t("preferences.density.label")}
        </label>
        <Select
          id={densityId}
          value={density}
          onValueChange={setDensity}
          options={DENSITY_OPTIONS.map((value) => ({
            value,
            label: t(`preferences.density.${value}`),
          }))}
        />
      </div>

      <div className="grid gap-1">
        <label htmlFor={languageId} className="text-xs font-medium text-muted-foreground">
          {t("preferences.language.label")}
        </label>
        <Select
          id={languageId}
          value={language}
          onValueChange={setLanguage}
          options={LANGUAGE_OPTIONS.map((value) => ({
            value,
            label: t(`languageNames.${value}`),
          }))}
        />
      </div>
    </section>
  );
}
