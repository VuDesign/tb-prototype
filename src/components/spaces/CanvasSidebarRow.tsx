import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { CanvasSidebarMenu } from "@/components/spaces/CanvasSidebarMenu";
import { SidebarMenuSubItem } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type CanvasSidebarRowProps = {
  label: string;
  isActive: boolean;
  onOpen: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
};

export function CanvasSidebarRow({
  label,
  isActive,
  onOpen,
  onRename,
  onDelete,
}: CanvasSidebarRowProps) {
  return (
    <SidebarMenuSubItem className="group/canvas-row w-full min-w-0">
      <div
        role="button"
        tabIndex={0}
        className={cn(
          "flex h-8 w-full min-w-0 cursor-pointer items-center gap-0 overflow-hidden rounded-md px-2 text-xs text-sidebar-foreground outline-none ring-sidebar-ring",
          "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2",
          isActive && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
        )}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen();
          }
        }}
      >
        <SidebarInlineRename
          value={label}
          onSave={onRename}
          className="min-w-0 flex-1 normal-case"
          interactive={false}
        />
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <CanvasSidebarMenu onDelete={onDelete} />
        </div>
      </div>
    </SidebarMenuSubItem>
  );
}
