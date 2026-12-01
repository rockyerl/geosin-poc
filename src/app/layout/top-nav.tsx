import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

export function TopNav() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t("nav.label")}
      className="flex items-center gap-1 rounded-md border border-border bg-surface-inset p-0.5"
    >
      {NAV_ITEMS.map((item) => {
        const label = t(item.labelKey);
        return (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "relative inline-flex h-row shrink-0 items-center gap-2 rounded-sm px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                // Active state pairs surface elevation + font weight + primary bottom indicator bar (never colour alone).
                isActive &&
                  "bg-card font-semibold text-foreground shadow-elevation-1 after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary",
              )
            }
          >
            <item.icon aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
