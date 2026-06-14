import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { DocumentLinkSuggestionsList } from "@/components/documents/DocumentLinkSuggestionsList";
import type { ProjectEntityLinkTarget } from "@/lib/project-entity-links";
import { cn } from "@/lib/utils";

const MENU_MIN_WIDTH = 280;

type DocumentLinkSuggestionsMenuProps = {
  open: boolean;
  position: { top: number; left: number } | null;
  targets: ProjectEntityLinkTarget[];
  activeIndex: number;
  onSelect: (target: ProjectEntityLinkTarget) => void;
  onActiveIndexChange: (index: number) => void;
  className?: string;
};

export function DocumentLinkSuggestionsMenu({
  open,
  position,
  targets,
  activeIndex,
  onSelect,
  onActiveIndexChange,
  className,
}: DocumentLinkSuggestionsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [adjustedPosition, setAdjustedPosition] = useState(position);

  useLayoutEffect(() => {
    if (!open || !position) {
      setAdjustedPosition(null);
      return;
    }

    const updatePosition = () => {
      const menu = menuRef.current;
      const menuHeight = menu?.offsetHeight ?? 200;
      const menuWidth = menu?.offsetWidth ?? MENU_MIN_WIDTH;

      let top = position.top;
      if (top + menuHeight > window.innerHeight - 8) {
        top = Math.max(8, position.top - menuHeight - 8);
      }

      const left = Math.min(
        Math.max(8, position.left),
        window.innerWidth - menuWidth - 8,
      );

      setAdjustedPosition({ top, left });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, position, targets.length]);

  if (!open || !adjustedPosition) return null;

  return createPortal(
    <div
      ref={menuRef}
      className={cn(
        "fixed z-[200] max-h-56 min-w-[280px] overflow-y-auto rounded-md border border-border bg-background p-1 shadow-md",
        className,
      )}
      style={{ top: adjustedPosition.top, left: adjustedPosition.left }}
      role="listbox"
      aria-label="Entity link suggestions"
    >
      <DocumentLinkSuggestionsList
        targets={targets}
        activeIndex={activeIndex}
        onSelect={onSelect}
        onActiveIndexChange={onActiveIndexChange}
        emptyMessage="No matching entities in this project."
      />
    </div>,
    document.body,
  );
}
