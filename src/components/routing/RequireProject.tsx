import { Navigate, Outlet, useParams } from "react-router-dom";

import { useWorkspace } from "@/contexts/WorkspaceContext";

export function RequireProject() {
  const { projectId } = useParams<{ projectId: string }>();
  const { getProject, userOwnsProject, onboardingCompleted } = useWorkspace();

  if (!onboardingCompleted) {
    return <Navigate to="/overview" replace />;
  }

  if (!projectId) {
    return <Navigate to="/overview" replace />;
  }

  const project = getProject(projectId);
  if (!project || !userOwnsProject(projectId)) {
    return <Navigate to="/overview" replace />;
  }

  return <Outlet />;
}
