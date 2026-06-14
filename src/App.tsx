import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/layout/AppShell";
import { Toaster } from "@/components/ui/sonner";
import { RequireProject } from "@/components/routing/RequireProject";
import { RequireSpace } from "@/components/routing/RequireSpace";
import { RequireThread } from "@/components/routing/RequireThread";
import { RootRedirect } from "@/components/routing/RootRedirect";
import OrganizationPage from "@/pages/OrganizationPage";
import OverviewPage from "@/pages/OverviewPage";
import ProjectOverviewPage from "@/pages/projects/ProjectOverviewPage";
import SpacePage from "@/pages/spaces/SpacePage";
import SpaceSettingsPage from "@/pages/spaces/SpaceSettingsPage";
import ThreadPage from "@/pages/threads/ThreadPage";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        <Route index element={<RootRedirect />} />

        <Route element={<AppShell />}>
          <Route path="overview" element={<OverviewPage />} />
          <Route path="organization" element={<OrganizationPage />} />
          <Route element={<RequireProject />}>
            <Route path="projects/:projectId" element={<Navigate to="overview" replace />} />
            <Route path="projects/:projectId/overview" element={<ProjectOverviewPage />} />
            <Route element={<RequireSpace />}>
              <Route path="projects/:projectId/spaces/:spaceId" element={<SpacePage />} />
              <Route
                path="projects/:projectId/spaces/:spaceId/settings/:section"
                element={<SpaceSettingsPage />}
              />
              <Route element={<RequireThread />}>
                <Route
                  path="projects/:projectId/spaces/:spaceId/threads/:threadId"
                  element={<ThreadPage />}
                />
              </Route>
            </Route>
            <Route
              path="projects/:projectId/threads/:threadId"
              element={<LegacyThreadRedirect />}
            />
          </Route>
        </Route>

        <Route path="onboarding/*" element={<Navigate to="/overview" replace />} />
        <Route path="app" element={<Navigate to="/overview" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function LegacyThreadRedirect() {
  return <Navigate to="/overview" replace />;
}
