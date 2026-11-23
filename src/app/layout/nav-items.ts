import {
  CalendarRange,
  Map as MapIcon,
  NotebookPen,
  Search,
  Share2,
  ShieldCheck,
} from "lucide-react";
import type { ComponentType } from "react";
import { hasRole, type Role } from "@/lib/auth/roles";

export interface NavItem {
  id: "search" | "graph" | "map" | "timeline" | "notes" | "audit";
  path: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  labelKey: `nav.${NavItem["id"]}`;
  requiredRole?: Role;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "search", path: "search", icon: Search, labelKey: "nav.search" },
  { id: "graph", path: "graph", icon: Share2, labelKey: "nav.graph" },
  { id: "map", path: "map", icon: MapIcon, labelKey: "nav.map" },
  { id: "timeline", path: "timeline", icon: CalendarRange, labelKey: "nav.timeline" },
  { id: "notes", path: "notes", icon: NotebookPen, labelKey: "nav.notes" },
  { id: "audit", path: "audit", icon: ShieldCheck, labelKey: "nav.audit", requiredRole: "auditor" },
];

// UI convenience only; the gateway enforces roles.
export function visibleNavItems(roles: readonly Role[]): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.requiredRole || hasRole(roles, item.requiredRole));
}
