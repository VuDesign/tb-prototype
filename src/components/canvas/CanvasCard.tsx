import type { ReactNode } from "react";
import { MessageSquare, Layers } from "lucide-react";

import { cn } from "@/lib/utils";

type CanvasCardProps = {
  title: string;
  subtitle?: string;
  variant: "thread" | "chat";
  style?: React.CSSProperties;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
};

export function CanvasCard({
  title,
  subtitle,
  variant,
  style,
  onClick,
  children,
  className,
}: CanvasCardProps) {
  const Icon = variant === "thread" ? Layers : MessageSquare;

  return (
    <div
      className={cn(
        "absolute w-64 rounded-lg border bg-card shadow-sm transition-shadow",
        onClick && "cursor-pointer hover:border-primary/40 hover:shadow-md",
        className,
      )}
      style={style}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="flex items-start gap-2 border-b px-3 py-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="p-3">{children}</div>}
    </div>
  );
}
