import { getDocumentBreadcrumb, getDocumentsForSpace } from "@/lib/document-tree";
import { documentNodePath, spacePath } from "@/lib/onboarding-routes";
import { resolveSpaceType } from "@/lib/space-types";
import type { DocumentNode, Space } from "@/types/workspace";

export type ProjectEntityKind = "document" | "folder" | "space" | "component";

export type ProjectEntityLinkTarget = {
  id: string;
  kind: ProjectEntityKind;
  name: string;
  spaceId: string;
  spaceName: string;
  pathLabel: string;
  href: string;
};

export type ParsedProjectEntityLink =
  | { type: "document"; projectId: string; spaceId: string; nodeId: string }
  | { type: "space"; projectId: string; spaceId: string; spaceKind: "document" | "thread" | "component" };

const DOCUMENT_NODE_PATH_RE =
  /^\/projects\/([^/]+)\/spaces\/([^/]+)\/documents\/([^/]+)$/;
const SPACE_PATH_RE = /^\/projects\/([^/]+)\/spaces\/([^/]+)$/;

function parsePathname(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed) return null;

  try {
    return trimmed.startsWith("http")
      ? new URL(trimmed).pathname
      : trimmed.startsWith("/")
        ? trimmed
        : `/${trimmed}`;
  } catch {
    return null;
  }
}

export function parseProjectEntityLink(href: string): ParsedProjectEntityLink | null {
  const pathname = parsePathname(href);
  if (!pathname) return null;

  const documentMatch = pathname.match(DOCUMENT_NODE_PATH_RE);
  if (documentMatch) {
    return {
      type: "document",
      projectId: documentMatch[1],
      spaceId: documentMatch[2],
      nodeId: documentMatch[3],
    };
  }

  const spaceMatch = pathname.match(SPACE_PATH_RE);
  if (spaceMatch) {
    return {
      type: "space",
      projectId: spaceMatch[1],
      spaceId: spaceMatch[2],
      spaceKind: "document",
    };
  }

  return null;
}

export function isInternalProjectLink(href: string): boolean {
  return parseProjectEntityLink(href) !== null;
}

export function formatProjectEntitySuggestionLabel(target: ProjectEntityLinkTarget): string {
  if (target.kind === "space" || target.kind === "component") {
    return `${target.name} | ${target.kind === "component" ? "component" : "space"}`;
  }
  return `${target.name} | ${target.spaceName}`;
}

export function formatProjectEntityKindLabel(kind: ProjectEntityKind): string {
  switch (kind) {
    case "document":
      return "Document";
    case "folder":
      return "Folder";
    case "space":
      return "Space";
    case "component":
      return "Component";
  }
}

export function filterProjectEntityLinkTargets(
  targets: ProjectEntityLinkTarget[],
  query: string,
  limit = 8,
): ProjectEntityLinkTarget[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  const scored = targets
    .map((target) => {
      const name = target.name.toLowerCase();
      const spaceName = target.spaceName.toLowerCase();
      const pathLabel = target.pathLabel.toLowerCase();
      const suggestionLabel = formatProjectEntitySuggestionLabel(target).toLowerCase();
      const kindLabel = formatProjectEntityKindLabel(target.kind).toLowerCase();

      let score = 0;
      if (name === normalizedQuery) score += 200;
      else if (name.startsWith(normalizedQuery)) score += 100;
      else if (name.includes(normalizedQuery)) score += 50;
      if (spaceName.startsWith(normalizedQuery)) score += 40;
      else if (spaceName.includes(normalizedQuery)) score += 20;
      if (suggestionLabel.includes(normalizedQuery)) score += 30;
      if (pathLabel.includes(normalizedQuery)) score += 15;
      if (kindLabel.startsWith(normalizedQuery)) score += 25;

      return score > 0 ? { target, score } : null;
    })
    .filter((item): item is { target: ProjectEntityLinkTarget; score: number } => item !== null);

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.target.name.localeCompare(b.target.name, undefined, { sensitivity: "base" });
    })
    .slice(0, limit)
    .map((item) => item.target);
}

export function buildProjectEntityLinkTargets(
  projectId: string,
  spaces: Space[],
  documents: DocumentNode[],
  excludeNodeId?: string,
): ProjectEntityLinkTarget[] {
  const targets: ProjectEntityLinkTarget[] = [];

  for (const space of spaces) {
    const spaceType = resolveSpaceType(space.type);
    const spaceKind: ProjectEntityKind = spaceType === "component" ? "component" : "space";

    targets.push({
      id: `space:${space.id}`,
      kind: spaceKind,
      name: space.name,
      spaceId: space.id,
      spaceName: space.name,
      pathLabel: formatProjectEntityKindLabel(spaceKind),
      href: spacePath(projectId, space.id),
    });

    if (spaceType !== "document") continue;

    const spaceDocs = getDocumentsForSpace(documents, space.id);
    for (const node of spaceDocs) {
      if (node.id === excludeNodeId) continue;

      const breadcrumb = getDocumentBreadcrumb(spaceDocs, node.id);
      const folderPath = breadcrumb
        .slice(0, -1)
        .map((item) => item.name)
        .join(" / ");
      const pathLabel = folderPath ? `${space.name} / ${folderPath}` : space.name;

      targets.push({
        id: `node:${node.id}`,
        kind: node.kind,
        name: node.name,
        spaceId: space.id,
        spaceName: space.name,
        pathLabel,
        href: documentNodePath(projectId, space.id, node.id),
      });
    }
  }

  return targets.sort((a, b) => {
    const nameCompare = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    if (nameCompare !== 0) return nameCompare;
    return a.kind.localeCompare(b.kind);
  });
}
