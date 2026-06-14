import { Navigate } from "react-router-dom";

import { useWorkspace } from "@/contexts/WorkspaceContext";
import { projectOverviewPath, spacePath } from "@/lib/onboarding-routes";

export function RootRedirect() {
  const { onboardingCompleted, activeProjectId, getSpacesForProject } = useWorkspace();

  if (onboardingCompleted && activeProjectId) {
    const spaces = getSpacesForProject(activeProjectId);
    const firstSpace = spaces[0];
    if (firstSpace) {
      return <Navigate to={spacePath(activeProjectId, firstSpace.id)} replace />;
    }
    return <Navigate to={projectOverviewPath(activeProjectId)} replace />;
  }

  return <Navigate to="/overview" replace />;
}
