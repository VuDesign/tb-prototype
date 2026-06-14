import type { ReactNode } from "react";
import { FileText, Import, MessageSquare, MousePointer2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DEFAULT_CANVAS_TOOL,
  selectCanvasTool,
  type CanvasTool,
} from "@/lib/canvas-tools";
import { cn } from "@/lib/utils";

const toolButtonClass =
  "h-8 w-8 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground";

const toolButtonActiveClass =
  "bg-accent text-primary hover:bg-accent/90 hover:text-primary";

type CanvasFloatingToolbarProps = {
  activeTool: CanvasTool;
  onActiveToolChange: (tool: CanvasTool) => void;
  chatDisabled?: boolean;
  className?: string;
};

type ToolButtonProps = {
  tool: CanvasTool;
  label: string;
  activeTool: CanvasTool;
  disabled?: boolean;
  onActiveToolChange: (tool: CanvasTool) => void;
  children: ReactNode;
};

function ToolButton({
  tool,
  label,
  activeTool,
  disabled,
  onActiveToolChange,
  children,
}: ToolButtonProps) {
  const isActive = activeTool === tool;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(toolButtonClass, isActive && toolButtonActiveClass)}
      aria-label={label}
      aria-pressed={isActive}
      disabled={disabled}
      onClick={() => onActiveToolChange(selectCanvasTool(activeTool, tool))}
    >
      {children}
    </Button>
  );
}

export function CanvasFloatingToolbar({
  activeTool,
  onActiveToolChange,
  chatDisabled,
  className,
}: CanvasFloatingToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Canvas actions"
      className={cn(
        "flex items-center gap-0 rounded-md border bg-background/95 p-0.5 shadow-sm backdrop-blur-sm",
        className,
      )}
    >
      <ToolButton
        tool={DEFAULT_CANVAS_TOOL}
        label="Select and pan"
        activeTool={activeTool}
        onActiveToolChange={onActiveToolChange}
      >
        <MousePointer2 className="h-4 w-4" />
      </ToolButton>
      <ToolButton
        tool="chat"
        label="Place chat"
        activeTool={activeTool}
        disabled={chatDisabled}
        onActiveToolChange={onActiveToolChange}
      >
        <MessageSquare className="h-4 w-4" />
      </ToolButton>
      <ToolButton
        tool="document"
        label="Place document"
        activeTool={activeTool}
        onActiveToolChange={onActiveToolChange}
      >
        <FileText className="h-4 w-4" />
      </ToolButton>
      <ToolButton
        tool="import"
        label="Import"
        activeTool={activeTool}
        onActiveToolChange={onActiveToolChange}
      >
        <Import className="h-4 w-4" />
      </ToolButton>
    </div>
  );
}
