import type { ReactNode } from "react";

import { SidebarCollapseTriggerStacked } from "@/components/layout/SidebarCollapseTrigger";
import { SidebarHeader } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type SidebarNavigationHeaderProps = {
  children: ReactNode;
  className?: string;
};

/** Fixed 56px chrome row; pair with {@link SidebarContent} for the nav body. */
export function SidebarNavigationHeader({ children, className }: SidebarNavigationHeaderProps) {
  return (
    <>
      <SidebarHeader
        className={cn(
          "h-14 shrink-0 gap-0 border-b border-sidebar-border p-0",
          className,
        )}
      >
        <div className="flex h-14 w-full min-w-0 items-center gap-1 px-2 group-data-[collapsible=icon]:justify-center">
          {children}
        </div>
      </SidebarHeader>
      <SidebarCollapseTriggerStacked />
    </>
  );
}
