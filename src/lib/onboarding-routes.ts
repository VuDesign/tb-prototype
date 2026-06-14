export function projectOverviewPath(projectId: string): string {
  return `/projects/${projectId}/overview`;
}

/** @deprecated Use projectOverviewPath */
export function projectDashboardPath(projectId: string): string {
  return projectOverviewPath(projectId);
}

export function spacePath(projectId: string, spaceId: string): string {
  return `/projects/${projectId}/spaces/${spaceId}`;
}

export function documentNodePath(
  projectId: string,
  spaceId: string,
  nodeId: string,
): string {
  return `/projects/${projectId}/spaces/${spaceId}/documents/${nodeId}`;
}

export function spaceSettingsPath(
  projectId: string,
  spaceId: string,
  section: string = "general",
): string {
  return `/projects/${projectId}/spaces/${spaceId}/settings/${section}`;
}

export function threadPath(projectId: string, spaceId: string, threadId: string): string {
  return `/projects/${projectId}/spaces/${spaceId}/threads/${threadId}`;
}

export function getProjectIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/projects\/([^/]+)/);
  return match?.[1] ?? null;
}

export function getSpaceIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/projects\/[^/]+\/spaces\/([^/]+)/);
  return match?.[1] ?? null;
}
