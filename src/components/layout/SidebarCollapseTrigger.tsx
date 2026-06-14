import { SidebarMenuAction, SidebarMenuItem, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type SidebarCollapseTriggerInlineProps = {
  /** Positioning for the expanded (inline) menu action. */
  actionClassName?: string;
};

/** Toggle on the right of the header row when the sidebar is expanded. */
export function SidebarCollapseTriggerInline({ actionClassName }: SidebarCollapseTriggerInlineProps) {
  return (
    <SidebarMenuAction asChild className={cn("group-data-[collapsible=icon]:hidden", actionClassName)}>
      <SidebarTrigger />
    </SidebarMenuAction>
  );
}

/** Toggle centered below the logo/icon when the sidebar is collapsed. */
export function SidebarCollapseTriggerStacked() {
  return (
    <SidebarMenuItem className="hidden w-full group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:py-0.5">
      <SidebarTrigger className="shrink-0" />
    </SidebarMenuItem>
  );
}
