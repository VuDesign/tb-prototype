import type { LucideIcon } from "lucide-react";
import {
  Archive,
  BookOpen,
  Box,
  Compass,
  Database,
  FileText,
  Folder,
  Globe,
  Layers,
  LayoutGrid,
  Lightbulb,
  Map,
  MessageSquare,
  Palette,
  PenLine,
  Rocket,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";

import type { Space } from "@/types/workspace";

export const DEFAULT_SPACE_ICON = "box" as const;
export const DEFAULT_SPACE_COLOR = "blue" as const;

/** Icons shown before the user expands the picker (one row at grid-cols-5). */
export const SPACE_ICON_COLLAPSED_COUNT = 5;
/** Additional icons revealed when the user clicks “More icons”. */
export const SPACE_ICON_EXPANDED_EXTRA_COUNT = 15;

export const SPACE_ICON_IDS = [
  "box",
  "layout-grid",
  "book-open",
  "lightbulb",
  "compass",
  "file-text",
  "palette",
  "rocket",
  "database",
  "users",
  "folder",
  "layers",
  "map",
  "globe",
  "sparkles",
  "target",
  "zap",
  "pen-line",
  "message-square",
  "archive",
] as const;

export type SpaceIconId = (typeof SPACE_ICON_IDS)[number];

export const SPACE_COLOR_IDS = [
  "blue",
  "violet",
  "green",
  "amber",
  "rose",
  "cyan",
  "orange",
  "slate",
] as const;

export type SpaceIconColorId = (typeof SPACE_COLOR_IDS)[number];

const SPACE_ICONS: Record<SpaceIconId, LucideIcon> = {
  box: Box,
  "layout-grid": LayoutGrid,
  "book-open": BookOpen,
  lightbulb: Lightbulb,
  compass: Compass,
  "file-text": FileText,
  palette: Palette,
  rocket: Rocket,
  database: Database,
  users: Users,
  folder: Folder,
  layers: Layers,
  map: Map,
  globe: Globe,
  sparkles: Sparkles,
  target: Target,
  zap: Zap,
  "pen-line": PenLine,
  "message-square": MessageSquare,
  archive: Archive,
};

export const SPACE_COLOR_STYLES: Record<
  SpaceIconColorId,
  { swatch: string; icon: string; bg: string }
> = {
  blue: { swatch: "bg-blue-500", icon: "text-blue-600", bg: "bg-blue-500/15" },
  violet: { swatch: "bg-violet-500", icon: "text-violet-600", bg: "bg-violet-500/15" },
  green: { swatch: "bg-emerald-500", icon: "text-emerald-600", bg: "bg-emerald-500/15" },
  amber: { swatch: "bg-amber-500", icon: "text-amber-600", bg: "bg-amber-500/15" },
  rose: { swatch: "bg-rose-500", icon: "text-rose-600", bg: "bg-rose-500/15" },
  cyan: { swatch: "bg-cyan-500", icon: "text-cyan-600", bg: "bg-cyan-500/15" },
  orange: { swatch: "bg-orange-500", icon: "text-orange-600", bg: "bg-orange-500/15" },
  slate: { swatch: "bg-slate-500", icon: "text-slate-600", bg: "bg-slate-500/15" },
};

export function resolveSpaceIconId(icon?: string | null): SpaceIconId {
  if (icon && SPACE_ICON_IDS.includes(icon as SpaceIconId)) {
    return icon as SpaceIconId;
  }
  return DEFAULT_SPACE_ICON;
}

export function resolveSpaceColorId(color?: string | null): SpaceIconColorId {
  if (color && SPACE_COLOR_IDS.includes(color as SpaceIconColorId)) {
    return color as SpaceIconColorId;
  }
  return DEFAULT_SPACE_COLOR;
}

export function getSpaceLucideIcon(icon?: string | null): LucideIcon {
  return SPACE_ICONS[resolveSpaceIconId(icon)];
}

export function getSpaceAppearance(space: Pick<Space, "icon" | "color">) {
  const iconId = resolveSpaceIconId(space.icon);
  const colorId = resolveSpaceColorId(space.color);
  return {
    iconId,
    colorId,
    Icon: SPACE_ICONS[iconId],
    styles: SPACE_COLOR_STYLES[colorId],
  };
}

export function suggestSpaceName(existing: Space[]): string {
  const taken = new Set(existing.map((s) => s.name.trim().toLowerCase()));
  let index = existing.length + 1;
  let name = `Space ${index}`;
  while (taken.has(name.toLowerCase())) {
    index += 1;
    name = `Space ${index}`;
  }
  return name;
}
