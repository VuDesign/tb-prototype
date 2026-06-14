import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { OrgSidebar } from "@/components/layout/OrgSidebar";
import { ProjectSidebar } from "@/components/layout/ProjectSidebar";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getProjectIdFromPath } from "@/lib/onboarding-routes";

export function AppSidebar() {
  const location = useLocation();
  const { setActiveProjectId, userOwnsProject } = useWorkspace();

  const projectId = getProjectIdFromPath(location.pathname);
  const inProjectContext = projectId && userOwnsProject(projectId);

  useEffect(() => {
    setActiveProjectId(inProjectContext ? projectId : null);
  }, [inProjectContext, projectId, setActiveProjectId]);

  if (inProjectContext && projectId) {
    return <ProjectSidebar projectId={projectId} />;
  }

  return <OrgSidebar />;
}
