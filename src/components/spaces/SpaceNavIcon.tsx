import { getSpaceAppearance } from "@/lib/space-appearance";
import { cn } from "@/lib/utils";
import type { Space } from "@/types/workspace";

type SpaceNavIconProps = {
  space: Pick<Space, "icon" | "color">;
  /** Sidebar row: colored icon only, 20px. Tile: icon on tinted background (dialogs, overview). */
  variant?: "nav" | "tile";
  className?: string;
  iconClassName?: string;
};

/** Space icon with user-selected color accent. */
export function SpaceNavIcon({
  space,
  variant = "nav",
  className,
  iconClassName,
}: SpaceNavIconProps) {
  const { Icon, styles } = getSpaceAppearance(space);

  if (variant === "nav") {
    return (
      <Icon
        className={cn("!size-5 shrink-0", styles.icon, iconClassName, className)}
        aria-hidden
      />
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[4px]",
        styles.bg,
        className,
      )}
      aria-hidden
    >
      <Icon className={cn("size-4", styles.icon, iconClassName)} />
    </span>
  );
}
