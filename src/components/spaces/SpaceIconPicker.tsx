import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  SPACE_ICON_COLLAPSED_COUNT,
  SPACE_ICON_EXPANDED_EXTRA_COUNT,
  SPACE_ICON_IDS,
  getSpaceLucideIcon,
  type SpaceIconId,
} from "@/lib/space-appearance";
import { cn } from "@/lib/utils";

type SpaceIconPickerProps = {
  value: SpaceIconId;
  onChange: (iconId: SpaceIconId) => void;
  disabled?: boolean;
  className?: string;
};

function iconButtonClass(selected: boolean) {
  return cn(
    "flex h-9 w-full items-center justify-center rounded-input border transition-colors",
    selected
      ? "border-primary bg-primary/10 text-primary"
      : "border-transparent bg-muted/60 text-muted-foreground hover:bg-muted",
  );
}

export function SpaceIconPicker({
  value,
  onChange,
  disabled,
  className,
}: SpaceIconPickerProps) {
  const expandedIconCount = SPACE_ICON_COLLAPSED_COUNT + SPACE_ICON_EXPANDED_EXTRA_COUNT;
  const hasMore = SPACE_ICON_IDS.length > SPACE_ICON_COLLAPSED_COUNT;
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const selectedIndex = SPACE_ICON_IDS.indexOf(value);
    if (selectedIndex >= SPACE_ICON_COLLAPSED_COUNT) {
      setExpanded(true);
    }
  }, [value]);

  const visibleIds = expanded
    ? SPACE_ICON_IDS.slice(0, expandedIconCount)
    : SPACE_ICON_IDS.slice(0, SPACE_ICON_COLLAPSED_COUNT);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="grid w-full grid-cols-5 gap-1.5">
        {visibleIds.map((id) => {
          const Icon = getSpaceLucideIcon(id);
          const selected = value === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={`Icon ${id}`}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(id)}
              className={iconButtonClass(selected)}
            >
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>
      {hasMore ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 px-2 text-xs text-muted-foreground"
          disabled={disabled}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              <ChevronUp className="size-3.5 shrink-0" />
              Show fewer icons
            </>
          ) : (
            <>
              <ChevronDown className="size-3.5 shrink-0" />
              More icons
            </>
          )}
        </Button>
      ) : null}
    </div>
  );
}
