import { Boxes, FileText, Folder, Layers } from "lucide-react";

import {
  formatProjectEntityKindLabel,
  formatProjectEntitySuggestionLabel,
  type ProjectEntityKind,
  type ProjectEntityLinkTarget,
} from "@/lib/project-entity-links";
import { cn } from "@/lib/utils";

type DocumentLinkSuggestionsListProps = {
  targets: ProjectEntityLinkTarget[];
  activeIndex: number;
  onSelect: (target: ProjectEntityLinkTarget) => void;
  onActiveIndexChange?: (index: number) => void;
  emptyMessage?: string;
  className?: string;
  itemClassName?: string;
};

const kindIcons: Record<ProjectEntityKind, typeof FileText> = {
  document: FileText,
  folder: Folder,
  space: Layers,
  component: Boxes,
};

export function DocumentLinkSuggestionsList({
  targets,
  activeIndex,
  onSelect,
  onActiveIndexChange,
  emptyMessage = "No matching project entities.",
  className,
  itemClassName,
}: DocumentLinkSuggestionsListProps) {
  if (targets.length === 0) {
    return (
      <p className={cn("px-3 py-4 text-center text-sm text-muted-foreground", className)}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className={cn("space-y-0.5", className)} role="listbox">
      {targets.map((target, index) => {
        const Icon = kindIcons[target.kind];
        const isActive = index === activeIndex;
        const showPath =
          target.kind === "document" || target.kind === "folder"
            ? target.pathLabel !== target.spaceName
            : false;

        return (
          <li key={target.id} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={isActive}
              onMouseEnter={() => onActiveIndexChange?.(index)}
              onClick={() => onSelect(target)}
              className={cn(
                "flex w-full items-start gap-2 rounded-sm px-2.5 py-2 text-left transition-colors",
                isActive ? "bg-muted text-foreground" : "hover:bg-muted/60",
                itemClassName,
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {formatProjectEntitySuggestionLabel(target)}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {showPath
                    ? target.pathLabel
                    : formatProjectEntityKindLabel(target.kind)}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
