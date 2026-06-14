import type { LucideIcon } from "lucide-react";
import { Building2, LayoutGrid } from "lucide-react";

export type SidebarNavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
};

/** Top section: workspace-level navigation. */
export const mainNavItems: SidebarNavItem[] = [
  { title: "Overview", url: "/overview", icon: LayoutGrid },
  { title: "Organization", url: "/organization", icon: Building2 },
];
