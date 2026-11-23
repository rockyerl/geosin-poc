import { Command, PencilLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DummyIndicator } from "@/components/dummy-indicator";
import { Button } from "@/components/ui/button";
import { useCaseSession } from "@/lib/case-session";
import { UserMenu } from "./user-menu";

interface AppHeaderProps {
  onChangePurpose: () => void;
  onOpenPalette: () => void;
}

// The signature strip: case, purpose and the DUMMY mark stay on one line so the analyst always
// sees under which case and justification queries run.
export function AppHeader({ onChangePurpose, onOpenPalette }: AppHeaderProps) {
  const { t } = useTranslation();
  const caseTitle = useCaseSession((s) => s.caseTitle) ?? "";
  const purpose = useCaseSession((s) => s.purpose) ?? "";

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-card px-4 shadow-elevation-2">
      <h1 title={caseTitle} className="max-w-md min-w-0 truncate text-base font-semibold">
        {caseTitle}
      </h1>
      <button
        type="button"
        onClick={onChangePurpose}
        title={`${t("shell.purpose.label")}: ${purpose}`}
        aria-label={`${t("shell.changePurpose")}: ${purpose}`}
        className="inline-flex h-7 max-w-sm min-w-0 items-center gap-1.5 rounded-sm bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <PencilLine aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">{purpose}</span>
      </button>
      <div className="ml-auto flex items-center gap-3">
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
