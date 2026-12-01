import { Command, PencilLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DummyIndicator } from "@/components/dummy-indicator";
import { Button } from "@/components/ui/button";
import { useCaseSession } from "@/lib/case-session";
import { TopNav } from "./top-nav";
import { UserMenu } from "./user-menu";

interface AppHeaderProps {
  onChangePurpose: () => void;
  onOpenPalette: () => void;
}

// Unified top command bar: forest brand mark, horizontal 4-view navigation, active case + purpose,
// DUMMY badge, command palette trigger, and user preferences — freeing 100% width for the canvas.
export function AppHeader({ onChangePurpose, onOpenPalette }: AppHeaderProps) {
  const { t } = useTranslation();
  const caseTitle = useCaseSession((s) => s.caseTitle) ?? "";
  const purpose = useCaseSession((s) => s.purpose) ?? "";

  return (
    <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-2.5 border-b border-border bg-card px-4 py-1.5 shadow-elevation-2">
      {/* Forest Command-Room Brand Pill */}
      <div className="flex h-8 shrink-0 items-center gap-2 rounded-md border border-sidebar-border bg-sidebar px-2.5 text-sm font-semibold tracking-tight text-sidebar-foreground">
        <img src="/favicon.svg" alt="" className="size-4 shrink-0" />
        <span>{t("app.name")}</span>
      </div>

      {/* Primary Horizontal Navigation */}
      <TopNav />

      <span aria-hidden="true" className="hidden h-5 w-px bg-border xl:block" />

      {/* Active Case & Audit Purpose Context */}
      <div className="flex min-w-0 items-center gap-2">
        <h1
          title={caseTitle}
          className="max-w-48 min-w-0 truncate text-sm font-semibold text-foreground xl:max-w-64"
        >
          {caseTitle}
        </h1>
        <button
          type="button"
          onClick={onChangePurpose}
          title={`${t("shell.purpose.label")}: ${purpose}`}
          aria-label={`${t("shell.changePurpose")}: ${purpose}`}
          className="inline-flex h-7 max-w-48 min-w-0 items-center gap-1.5 rounded-sm border border-border bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground xl:max-w-64"
        >
          <PencilLine aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{purpose}</span>
        </button>
      </div>

      {/* Right Session & Command Cluster */}
      <div className="ml-auto flex items-center gap-2">
        <DummyIndicator />
        <Button variant="secondary" size="sm" onClick={onOpenPalette}>
          <Command aria-hidden="true" className="size-3.5" />
          {t("palette.open")}
          <kbd className="rounded-xs bg-surface-inset px-1 font-sans text-xs text-muted-foreground">
            Ctrl K
          </kbd>
        </Button>
        <UserMenu />
      </div>
    </header>
  );
}
