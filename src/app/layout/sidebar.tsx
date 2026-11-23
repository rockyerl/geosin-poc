import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils";
import { visibleNavItems } from "./nav-items";

export function Sidebar() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const toggleLabel = t(collapsed ? "nav.expand" : "nav.collapse");

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        collapsed ? "w-14" : "w-56",
      )}
    >
      <div className="flex h-12 items-center gap-2 px-4 text-base font-semibold">
        <img src="/favicon.svg" alt="" className="size-6" />
        <span className={cn(collapsed && "sr-only")}>{t("app.name")}</span>
      </div>

      <nav aria-label={t("nav.label")} className="flex flex-1 flex-col gap-1 p-2">
        {visibleNavItems(session.roles).map((item) => {
          const label = t(item.labelKey);
          return (
            <NavLink
              key={item.id}
              to={item.path}
              title={label}
              className={({ isActive }) =>
                cn(
                  "relative flex h-row items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-sidebar-ring",
                  // Active: tinted row plus a bar, so the state is not colour alone.
                  isActive &&
                    "bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-primary",
                )
              }
            >
              <item.icon aria-hidden="true" className="size-4 shrink-0" />
              <span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-2">
        <Button
          variant="ghost"
          size="icon"
          aria-expanded={!collapsed}
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={() => setCollapsed((c) => !c)}
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-sidebar-ring"
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-4" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-4" />
          )}
        </Button>
      </div>
    </aside>
  );
}
