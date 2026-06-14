import { Navigate, Outlet, useParams } from "react-router-dom";

import { useWorkspace } from "@/contexts/WorkspaceContext";
import { spacePath } from "@/lib/onboarding-routes";

export function RequireThread() {
  const { projectId, spaceId, threadId } = useParams<{
    projectId: string;
    spaceId: string;
    threadId: string;
  }>();
  const { getThread, userOwnsProject } = useWorkspace();

  if (!projectId || !spaceId || !threadId) {
    return <Navigate to="/overview" replace />;
  }

  if (!userOwnsProject(projectId)) {
    return <Navigate to="/overview" replace />;
  }

  const thread = getThread(threadId);
  if (!thread || thread.projectId !== projectId || thread.spaceId !== spaceId) {
    return <Navigate to={spacePath(projectId, spaceId)} replace />;
  }

  return <Outlet />;
}
