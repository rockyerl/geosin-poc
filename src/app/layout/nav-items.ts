import { CalendarRange, Map as MapIcon, Search, Share2 } from "lucide-react";
import type { ComponentType } from "react";

export interface NavItem {
  id: "map" | "search" | "graph" | "timeline";
  path: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  labelKey: `nav.${NavItem["id"]}`;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "map", path: "map", icon: MapIcon, labelKey: "nav.map" },
  { id: "search", path: "search", icon: Search, labelKey: "nav.search" },
  { id: "graph", path: "graph", icon: Share2, labelKey: "nav.graph" },
  { id: "timeline", path: "timeline", icon: CalendarRange, labelKey: "nav.timeline" },
];
