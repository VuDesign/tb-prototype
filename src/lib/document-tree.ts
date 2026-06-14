import type { DocumentNode } from "@/types/workspace";

export type DocumentTreeNode = DocumentNode & {
  children: DocumentTreeNode[];
};

function compareNodes(a: DocumentNode, b: DocumentNode): number {
  if (a.kind !== b.kind) {
    return a.kind === "folder" ? -1 : 1;
  }
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

export function getDocumentsForSpace(nodes: DocumentNode[], spaceId: string): DocumentNode[] {
  return nodes.filter((n) => n.spaceId === spaceId);
}

export function getChildDocuments(
  nodes: DocumentNode[],
  spaceId: string,
  parentId: string | null,
): DocumentNode[] {
  return getDocumentsForSpace(nodes, spaceId)
    .filter((n) => n.parentId === parentId)
    .sort(compareNodes);
}

export function buildDocumentTree(
  nodes: DocumentNode[],
  spaceId: string,
  parentId: string | null = null,
): DocumentTreeNode[] {
  return getChildDocuments(nodes, spaceId, parentId).map((node) => ({
    ...node,
    children: node.kind === "folder" ? buildDocumentTree(nodes, spaceId, node.id) : [],
  }));
}

export function collectDescendantIds(nodes: DocumentNode[], rootId: string): Set<string> {
  const ids = new Set<string>();
  const walk = (parentId: string) => {
    for (const node of nodes) {
      if (node.parentId === parentId) {
        ids.add(node.id);
        if (node.kind === "folder") walk(node.id);
      }
    }
  };
  walk(rootId);
  return ids;
}

export function getDocumentBreadcrumb(
  nodes: DocumentNode[],
  nodeId: string | null,
): DocumentNode[] {
  if (!nodeId) return [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const path: DocumentNode[] = [];
  let current = byId.get(nodeId);
  while (current) {
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

export type DocumentSearchResult = {
  node: DocumentNode;
  breadcrumb: DocumentNode[];
};

export function searchDocumentsInSpace(
  nodes: DocumentNode[],
  spaceId: string,
  query: string,
): DocumentSearchResult[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  const spaceNodes = getDocumentsForSpace(nodes, spaceId);
  const results: DocumentSearchResult[] = [];

  for (const node of spaceNodes) {
    const nameMatch = node.name.toLowerCase().includes(normalizedQuery);
    const contentMatch =
      node.kind === "document" &&
      (node.content?.toLowerCase().includes(normalizedQuery) ?? false);

    if (nameMatch || contentMatch) {
      results.push({
        node,
        breadcrumb: getDocumentBreadcrumb(spaceNodes, node.id),
      });
    }
  }

  return results.sort((a, b) => {
    if (a.node.kind !== b.node.kind) {
      return a.node.kind === "folder" ? -1 : 1;
    }
    return a.node.name.localeCompare(b.node.name, undefined, { sensitivity: "base" });
  });
}

/** Folder ids on the path from root to `nodeId` (excludes the node itself). */
export function getAncestorFolderIds(
  nodes: DocumentNode[],
  nodeId: string | null,
): string[] {
  const breadcrumb = getDocumentBreadcrumb(nodes, nodeId);
  return breadcrumb
    .slice(0, -1)
    .filter((node) => node.kind === "folder")
    .map((node) => node.id);
}
