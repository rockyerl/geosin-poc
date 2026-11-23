import { CircleUser, LogOut } from "lucide-react";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { PreferencesPanel } from "@/components/preferences-panel";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { hasRole } from "@/lib/auth/roles";
import { useCaseActions } from "../use-case-actions";

// Native popover: Esc and outside click close it, and focus returns to the trigger.
export function UserMenu() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { switchCase, logout } = useCaseActions();
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = () => panel.current?.hidePopover();

  return (
    <>
      <Button
        variant="ghost"
        popoverTarget={panelId}
        aria-label={t("shell.userMenu")}
        className="max-w-48 px-2"
      >
        <CircleUser aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{session.displayName}</span>
      </Button>
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        className="inset-auto top-14 right-4 m-0 hidden w-72 gap-3 rounded-md border border-border bg-popover p-gutter text-popover-foreground shadow-elevation-3 open:grid"
      >
        <div className="grid gap-0.5">
          <p className="truncate text-sm font-semibold">{session.displayName}</p>
          <p className="text-xs text-muted-foreground">
            {session.roles.map((r) => t(`roles.${r}`)).join(", ")}
          </p>
        </div>
        <div className="border-t border-border pt-3">
          <PreferencesPanel />
        </div>
        <div className="grid gap-1 border-t border-border pt-3">
          {hasRole(session.roles, "admin") ? (
            <Link
              to="admin/sources"
              onClick={close}
              className="flex h-row items-center rounded-sm px-2 text-sm hover:bg-muted"
            >
              {t("nav.sourceModes")}
            </Link>
          ) : null}
          <Button
            variant="ghost"
            className="justify-start"
            onClick={() => {
              close();
              switchCase();
            }}
          >
            {t("shell.switchCase")}
          </Button>
          <Button
            variant="ghost"
            className="justify-start"
            onClick={() => {
              void logout();
            }}
          >
            <LogOut aria-hidden="true" className="size-4" />
            {t("shell.logout")}
          </Button>
        </div>
      </div>
    </>
  );
}
