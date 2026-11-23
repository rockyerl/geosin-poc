import { useTranslation } from "react-i18next";
import { PreferencesPanel } from "@/components/preferences-panel";

// Placeholder until the 001/02 layout and routing replace it.
export function App() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-baseline gap-3 border-b border-border bg-card px-6 py-3">
        <h1 className="text-xl font-semibold">{t("app.name")}</h1>
        <p className="text-xs text-muted-foreground">{t("app.tagline")}</p>
      </header>
      <main className="flex justify-center p-6">
        <div className="grid w-full max-w-xl gap-6 rounded-lg border border-border bg-card p-6 shadow-elevation-1">
          <p className="text-sm text-muted-foreground">{t("scaffold.status")}</p>
          <PreferencesPanel />
        </div>
      </main>
    </div>
  );
}
