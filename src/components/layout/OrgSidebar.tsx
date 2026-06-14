import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { FolderKanban, Plus } from "lucide-react";

import { SidebarNavigationHeader } from "@/components/layout/SidebarNavigationHeader";
import { CreateProjectDialog } from "@/components/projects/CreateProjectDialog";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { projectOverviewPath } from "@/lib/onboarding-routes";
import { mainNavItems, type SidebarNavItem } from "@/lib/sidebar-nav";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";

function NavSection({
  label,
  items,
  emptyHint,
  action,
}: {
  label?: string;
  items: SidebarNavItem[];
  emptyHint?: string;
  action?: ReactNode;
}) {
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      {action}
      <SidebarGroupContent>
        {items.length === 0 ? (
          <p className="px-2 py-1 text-xs text-muted-foreground">{emptyHint ?? "Nothing here yet."}</p>
        ) : (
          <SidebarMenu>
            {items.map((item) => (
              <NavMenuItem key={item.url} item={item} />
            ))}
          </SidebarMenu>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function NavMenuItem({ item }: { item: SidebarNavItem }) {
  const location = useLocation();
  const isActive =
    location.pathname === item.url || location.pathname.startsWith(`${item.url}/`);
  const Icon = item.icon;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
        <Link to={item.url}>
          <Icon />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function OrgSidebar() {
  const { projects, onboardingCompleted } = useWorkspace();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  const projectNavItems: SidebarNavItem[] = projects.map((project) => ({
    title: project.name,
    url: projectOverviewPath(project.id),
    icon: FolderKanban,
  }));

  const handleCreateProject = () => {
    if (!onboardingCompleted) return;
    setCreateProjectOpen(true);
  };

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <CreateProjectDialog open={createProjectOpen} onOpenChange={setCreateProjectOpen} />
      <SidebarNavigationHeader>
        <Link
          to="/overview"
          className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-md outline-none ring-sidebar-ring hover:bg-sidebar-accent focus-visible:ring-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
        >
          <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <span className="text-xs font-bold">TB</span>
          </div>
          <div className="grid min-w-0 flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-semibold">TreadBase</span>
            <span className="truncate text-xs text-muted-foreground">Workspace</span>
          </div>
        </Link>
        <SidebarTrigger className="h-8 w-8 shrink-0 group-data-[collapsible=icon]:hidden" />
      </SidebarNavigationHeader>

      <SidebarContent className="min-h-0 flex-1">
        <NavSection items={mainNavItems} />
        <SidebarSeparator />
        <NavSection
          label="Projects"
          items={projectNavItems}
          emptyHint="No projects yet."
          action={
            onboardingCompleted ? (
              <SidebarGroupAction
                type="button"
                aria-label="Create project"
                onClick={handleCreateProject}
              >
                <Plus />
              </SidebarGroupAction>
            ) : undefined
          }
        />
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
