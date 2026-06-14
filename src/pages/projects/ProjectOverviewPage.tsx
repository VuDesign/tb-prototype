import { Link, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { SpaceNavIcon } from "@/components/spaces/SpaceNavIcon";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { spacePath } from "@/lib/onboarding-routes";

export default function ProjectOverviewPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { getProject, getSpacesForProject, getCanvasesForProject } = useWorkspace();

  const project = projectId ? getProject(projectId) : undefined;
  const spaces = projectId ? getSpacesForProject(projectId) : [];
  const canvases = projectId ? getCanvasesForProject(projectId) : [];

  if (!project || !projectId) {
    return null;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={
          project.description ||
          "Project-level overview. Open a space to work on canvases, threads, and AI chats."
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Spaces</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{spaces.length}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Canvases</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{canvases.length}</p>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Spaces</h2>
        <p className="text-sm text-muted-foreground">
          {project.type === "book_story"
            ? "Each space is a stage of your book — exploration, refinement, components, and final."
            : "Spaces organize work inside this project. Open one to add canvases, threads, and chats."}
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {spaces.map((space) => {
            const spaceCanvases = canvases.filter((c) => c.spaceId === space.id);
            return (
              <li key={space.id}>
                <Link
                  to={spacePath(projectId, space.id)}
                  className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-2">
                    <SpaceNavIcon
                      space={space}
                      variant="tile"
                      className="size-8 rounded-md"
                      iconClassName="size-4"
                    />
                    <div>
                    <span className="font-medium">{space.name}</span>
                    <p className="text-xs text-muted-foreground">
                      {spaceCanvases.length} canvas{spaceCanvases.length === 1 ? "" : "s"}
                    </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
