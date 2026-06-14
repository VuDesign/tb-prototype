import { Outlet } from "react-router-dom";

import { OnboardingModals } from "@/components/onboarding/OnboardingModals";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppChromeProvider, useAppChromeContext } from "@/contexts/AppChromeContext";
import { SpaceCanvasProvider } from "@/contexts/SpaceCanvasContext";
import { cn } from "@/lib/utils";
import { SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

function AppShellContent() {
  const { title, subtitle, headerContent, headerEnd, mainVariant } = useAppChromeContext();
  const { isMobile } = useSidebar();
  const isCanvas = mainVariant === "canvas";

  return (
    <SidebarInset className="h-svh min-h-0 overflow-hidden">
      <header className="z-40 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-white px-4">
        {isMobile ? <SidebarTrigger /> : null}
        {headerContent ? (
          <div className="flex min-w-0 flex-1 items-center overflow-hidden">{headerContent}</div>
        ) : title ? (
          <div className="flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden">
            <h1 className="shrink-0 truncate text-base font-semibold tracking-tight">{title}</h1>
            {subtitle ? (
              <span className="min-w-0 truncate text-sm font-normal text-muted-foreground">
                {subtitle}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="ml-auto flex shrink-0 items-center gap-1">{headerEnd}</div>
      </header>
      <main
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          isCanvas ? "overflow-hidden" : "overflow-auto p-6",
        )}
      >
        <Outlet />
      </main>
    </SidebarInset>
  );
}

export function AppShell() {
  return (
    <SidebarProvider defaultOpen>
      <AppChromeProvider>
        <SpaceCanvasProvider>
          <OnboardingModals />
          <AppSidebar />
          <AppShellContent />
        </SpaceCanvasProvider>
      </AppChromeProvider>
    </SidebarProvider>
  );
}
