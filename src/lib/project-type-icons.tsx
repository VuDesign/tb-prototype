import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  FlaskConical,
  Layers,
  Library,
  Package,
  Rocket,
} from "lucide-react";

import type { ProjectType } from "@/types/workspace";

export const PROJECT_TYPE_ICONS: Record<ProjectType, LucideIcon> = {
  product: Package,
  startup: Rocket,
  book_story: BookOpen,
  research: FlaskConical,
  personal_knowledgebase: Library,
  other: Layers,
};

type ProjectTypeIconProps = {
  type: ProjectType;
  className?: string;
};

export function ProjectTypeIcon({ type, className = "h-4 w-4 shrink-0 text-muted-foreground" }: ProjectTypeIconProps) {
  const Icon = PROJECT_TYPE_ICONS[type];
  return <Icon className={className} aria-hidden />;
}
