import { Navigate, Outlet, useParams } from "react-router-dom";

import { useWorkspace } from "@/contexts/WorkspaceContext";
import { projectOverviewPath } from "@/lib/onboarding-routes";

export function RequireSpace() {
  const { projectId, spaceId } = useParams<{ projectId: string; spaceId: string }>();
  const { getSpace, userOwnsProject } = useWorkspace();

  if (!projectId || !spaceId || !userOwnsProject(projectId)) {
    return <Navigate to="/overview" replace />;
  }

  const space = getSpace(spaceId);
  if (!space || space.projectId !== projectId) {
    return <Navigate to={projectOverviewPath(projectId)} replace />;
  }

  return <Outlet />;
}
