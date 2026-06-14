import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, LayoutGrid, Plus } from "lucide-react";

import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { SidebarNavigationHeader } from "@/components/layout/SidebarNavigationHeader";
import { DocumentTree } from "@/components/documents/DocumentTree";
import { CreateSpaceDialog } from "@/components/spaces/CreateSpaceDialog";
import { CanvasSidebarRow } from "@/components/spaces/CanvasSidebarRow";
import { NewCanvasSidebarControl } from "@/components/spaces/NewCanvasSidebarControl";
import { SpaceNavIcon } from "@/components/spaces/SpaceNavIcon";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useSpaceDragReorder } from "@/hooks/use-space-drag-reorder";
import { getCanvasesForSpaceSorted } from "@/lib/chat-thread-utils";
import { getCanvasDisplayTitle } from "@/lib/workspace-labels";
import { projectOverviewPath, spacePath } from "@/lib/onboarding-routes";
import { resolveSpaceColorId, resolveSpaceIconId } from "@/lib/space-appearance";
import { resolveSpaceType } from "@/lib/space-types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";

type ProjectSidebarProps = {
  projectId: string;
};

export function ProjectSidebar({ projectId }: ProjectSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    getProject,
    getSpacesForProject,
    getDocumentsForSpace,
    canvases,
    createCanvas,
    deleteCanvas,
    updateCanvasTitle,
    updateSpace,
    renameDocumentNode,
  } = useWorkspace();
  const {
    activeSpaceId,
    activeCanvasId,
    activeDocumentId,
    syncActiveSpace,
    setActiveCanvas,
    setActiveDocument,
    setFocusedChat,
    notifyCanvasOpen,
  } = useSpaceCanvas();
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  /** Space id while the user is typing a name for a new canvas. */
  const [namingCanvasSpaceId, setNamingCanvasSpaceId] = useState<string | null>(null);
  /** Which space section is expanded; only one at a time, usually the active space. */
  const [expandedSpaceId, setExpandedSpaceId] = useState<string | null>(null);
  const prevActiveSpaceIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (prevActiveSpaceIdRef.current !== activeSpaceId) {
      setExpandedSpaceId(activeSpaceId);
      prevActiveSpaceIdRef.current = activeSpaceId;
    }
  }, [activeSpaceId]);

  const isSpaceExpanded = useCallback(
    (spaceId: string) => expandedSpaceId === spaceId,
    [expandedSpaceId],
  );

  const { onSpacePointerDown, shouldSuppressSpaceClick, dropIndicator, isDraggingSpace } =
    useSpaceDragReorder(projectId);

  const project = getProject(projectId);
  const spaces = getSpacesForProject(projectId);

  const openCanvas = useCallback(
    (spaceId: string, canvasId: string) => {
      const path = spacePath(projectId, spaceId);
      flushSync(() => {
        syncActiveSpace(spaceId);
        setFocusedChat(null);
        setActiveCanvas(spaceId, canvasId, null);
        notifyCanvasOpen();
      });
      navigate(path, { state: { canvasId }, replace: location.pathname === path });
    },
    [
      location.pathname,
      navigate,
      notifyCanvasOpen,
      projectId,
      setActiveCanvas,
      setFocusedChat,
      syncActiveSpace,
    ],
  );

  const handleDeleteCanvas = useCallback(
    (spaceId: string, canvasId: string) => {
      const remaining = getCanvasesForSpaceSorted(canvases, spaceId).filter(
        (canvas) => canvas.id !== canvasId,
      );
      deleteCanvas(canvasId);
      if (activeCanvasId === canvasId) {
        setFocusedChat(null);
        setActiveCanvas(spaceId, remaining[0]?.id ?? null, null);
      }
    },
    [activeCanvasId, canvases, deleteCanvas, setActiveCanvas, setFocusedChat],
  );

  const handleCreateCanvas = useCallback(
    async (spaceId: string, title: string) => {
      setNamingCanvasSpaceId(null);
      const canvas = await createCanvas(projectId, spaceId, { title });
      flushSync(() => {
        setFocusedChat(null);
        syncActiveSpace(spaceId);
        setActiveCanvas(spaceId, canvas.id, null);
        notifyCanvasOpen();
      });
      navigate(spacePath(projectId, spaceId), { state: { canvasId: canvas.id } });
    },
    [createCanvas, navigate, notifyCanvasOpen, projectId, setActiveCanvas, setFocusedChat, syncActiveSpace],
  );

  if (!project) {
    return null;
  }

  const overviewPath = projectOverviewPath(projectId);
  /** Canvas list under a space row — keep border, restore horizontal inset for names. */
  const spaceNavSubClass =
    "mx-0 w-full min-w-0 translate-x-0 border-l border-sidebar-border py-0.5 pl-2.5 pr-1";
  const isOverviewActive =
    location.pathname === overviewPath || location.pathname === `/projects/${projectId}`;

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarNavigationHeader>
        <SidebarMenuButton
          asChild
          tooltip="Back to workspace"
          className="size-8 shrink-0 !p-0"
        >
          <Link to="/overview" className="flex size-8 items-center justify-center">
            <ArrowLeft className="size-4 shrink-0" />
            <span className="sr-only">Back to workspace</span>
          </Link>
        </SidebarMenuButton>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold leading-none group-data-[collapsible=icon]:hidden">
          {project.name}
        </p>
        <SidebarTrigger className="h-8 w-8 shrink-0 group-data-[collapsible=icon]:hidden" />
      </SidebarNavigationHeader>

      <SidebarContent className="min-h-0 flex-1">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isOverviewActive} tooltip="Overview">
                  <Link to={overviewPath}>
                    <LayoutGrid />
                    <span>Overview</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="pt-0">
          <div className="flex h-8 w-full min-w-0 items-center pr-1">
            <SidebarGroupLabel className="min-w-0 flex-1">Spaces</SidebarGroupLabel>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label="Create space"
              onClick={() => setCreateSpaceOpen(true)}
            >
              <Plus className="size-4 shrink-0" />
            </Button>
          </div>
          <SidebarGroupContent>
            {spaces.length === 0 ? (
              <p className="px-2 py-1 text-xs text-muted-foreground">No spaces yet.</p>
            ) : (
              <SidebarMenu>
                {spaces.map((space) => {
                  const href = spacePath(projectId, space.id);
                  const isSpaceInRoute =
                    location.pathname === href || location.pathname.startsWith(`${href}/`);
                  const isDocumentSpace = resolveSpaceType(space.type) === "document";
                  const isChildSelected =
                    isSpaceInRoute &&
                    activeSpaceId === space.id &&
                    (isDocumentSpace ? Boolean(activeDocumentId) : Boolean(activeCanvasId));
                  const isSpaceRowActive = location.pathname === href && !isChildSelected;
                  const spaceDocuments = getDocumentsForSpace(space.id);
                  const spaceCanvases = getCanvasesForSpaceSorted(canvases, space.id);
                  const hasNavItems = isDocumentSpace
                    ? spaceDocuments.length > 0
                    : true;

                  const expanded = isSpaceExpanded(space.id);

                  const openSpace = () => {
                    const firstCanvasId = spaceCanvases[0]?.id ?? null;
                    flushSync(() => {
                      syncActiveSpace(space.id);
                      setFocusedChat(null);
                      if (isDocumentSpace) {
                        setActiveDocument(null);
                      } else if (firstCanvasId) {
                        setActiveCanvas(space.id, firstCanvasId, null);
                        notifyCanvasOpen();
                      } else {
                        setActiveCanvas(space.id, null, null);
                      }
                    });
                    navigate(
                      href,
                      firstCanvasId ? { state: { canvasId: firstCanvasId } } : undefined,
                    );
                    if (hasNavItems && !expanded) {
                      setExpandedSpaceId(space.id);
                    }
                  };

                  const toggleSpaceExpanded = (event: React.MouseEvent) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setExpandedSpaceId(expanded ? null : space.id);
                  };

                  const showDropLineBefore =
                    isDraggingSpace &&
                    dropIndicator?.targetSpaceId === space.id &&
                    dropIndicator.position === "before";
                  const showDropLineAfter =
                    isDraggingSpace &&
                    dropIndicator?.targetSpaceId === space.id &&
                    dropIndicator.position === "after";

                  return (
                    <SidebarMenuItem key={space.id} className="relative">
                      {showDropLineBefore ? (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-x-2 top-0 z-20 h-0.5 -translate-y-1/2 rounded-full bg-blue-500"
                        />
                      ) : null}
                      <div
                        data-space-drag-item
                        data-space-id={space.id}
                        data-active={isSpaceRowActive}
                        data-state={hasNavItems && expanded ? "open" : undefined}
                        className={cn(
                          "relative flex h-8 w-full min-w-0 items-center gap-0 overflow-hidden pr-1 text-sm outline-none ring-sidebar-ring transition-colors duration-150",
                          isSpaceRowActive
                            ? "bg-gradient-to-r from-primary/10 to-white font-medium text-foreground before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                            : "text-sidebar-foreground hover:bg-sidebar-accent/45 hover:text-sidebar-accent-foreground",
                        )}
                        onPointerDown={(event) => onSpacePointerDown(event, space.id)}
                      >
                        <Link
                          to={href}
                          draggable={false}
                          onDragStart={(event) => event.preventDefault()}
                          className="flex h-8 min-w-0 flex-1 items-center gap-2 overflow-hidden px-2"
                          onClick={(event) => {
                            event.preventDefault();
                            if (shouldSuppressSpaceClick()) return;
                            openSpace();
                          }}
                        >
                          <SpaceNavIcon space={space} />
                          <SidebarInlineRename
                            value={space.name}
                            onSave={(name) =>
                              void updateSpace(space.id, {
                                name,
                                icon: resolveSpaceIconId(space.icon),
                                color: resolveSpaceColorId(space.color),
                              })
                            }
                            className="min-w-0 flex-1 normal-case font-medium"
                          />
                        </Link>
                        {hasNavItems ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 shrink-0"
                            aria-label={expanded ? "Collapse space" : "Expand space"}
                            aria-expanded={expanded}
                            onClick={toggleSpaceExpanded}
                          >
                            <ChevronRight
                              className={cn(
                                "size-4 shrink-0 text-muted-foreground transition-transform",
                                expanded && "rotate-90",
                                isSpaceRowActive && "text-foreground",
                              )}
                              aria-hidden
                            />
                          </Button>
                        ) : null}
                      </div>
                      {hasNavItems && expanded && isDocumentSpace ? (
                        <SidebarMenuSub data-space-subnav>
                          <li className="w-full min-w-0 list-none py-0.5">
                            <DocumentTree
                              nodes={spaceDocuments}
                              spaceId={space.id}
                              activeDocumentId={
                                isSpaceInRoute ? activeDocumentId : null
                              }
                              onSelectDocument={(documentId) => {
                                flushSync(() => {
                                  syncActiveSpace(space.id);
                                  setActiveDocument(documentId);
                                });
                                navigate(href);
                              }}
                              onRenameNode={(nodeId, name) => renameDocumentNode(nodeId, name)}
                              dense
                            />
                          </li>
                        </SidebarMenuSub>
                      ) : null}
                      {hasNavItems && expanded && !isDocumentSpace ? (
                        <SidebarMenuSub data-space-subnav className={spaceNavSubClass}>
                          {spaceCanvases.map((canvas) => {
                            const isCanvasActive =
                              isSpaceInRoute &&
                              activeSpaceId === space.id &&
                              activeCanvasId === canvas.id;

                            return (
                              <CanvasSidebarRow
                                key={canvas.id}
                                label={getCanvasDisplayTitle(canvas)}
                                isActive={isCanvasActive}
                                onOpen={() => openCanvas(space.id, canvas.id)}
                                onRename={(title) => updateCanvasTitle(canvas.id, title)}
                                onDelete={() => handleDeleteCanvas(space.id, canvas.id)}
                              />
                            );
                          })}
                          <NewCanvasSidebarControl
                            isNaming={namingCanvasSpaceId === space.id}
                            onStartNaming={() => setNamingCanvasSpaceId(space.id)}
                            onCancel={() => setNamingCanvasSpaceId(null)}
                            onCreate={(title) => handleCreateCanvas(space.id, title)}
                          />
                        </SidebarMenuSub>
                      ) : null}
                      {showDropLineAfter ? (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-x-2 bottom-0 z-20 h-0.5 translate-y-1/2 rounded-full bg-blue-500"
                        />
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />

      <CreateSpaceDialog
        open={createSpaceOpen}
        onOpenChange={setCreateSpaceOpen}
        projectId={projectId}
        existingSpaces={spaces}
        onCreated={(space) => {
          syncActiveSpace(space.id);
          setActiveCanvas(space.id, null, null);
          setActiveDocument(null);
          navigate(spacePath(projectId, space.id));
        }}
      />
    </Sidebar>
  );
}
