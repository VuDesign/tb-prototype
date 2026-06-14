import type { DocumentNode, DocumentNodeKind, DocumentStatus } from "@/types/workspace";

export type DocumentMetadataPatch = {
  summary?: string;
  tags?: string[];
  status?: DocumentStatus;
};

export function normalizeDocumentTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const tag of tags) {
    const value = tag.trim().toLowerCase();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    normalized.push(value);
  }
  return normalized;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createNode(
  projectId: string,
  spaceId: string,
  parentId: string | null,
  name: string,
  kind: DocumentNodeKind,
  content?: string,
): DocumentNode {
  const timestamp = nowIso();
  return {
    id: crypto.randomUUID(),
    projectId,
    spaceId,
    parentId,
    name,
    kind,
    content,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createDocumentFolder(
  projectId: string,
  spaceId: string,
  parentId: string | null,
  name: string,
): DocumentNode {
  return createNode(projectId, spaceId, parentId, name, "folder");
}

export function createDocumentFile(
  projectId: string,
  spaceId: string,
  parentId: string | null,
  name: string,
  content = "",
): DocumentNode {
  const trimmed = name.trim() || "Untitled";
  const fileName = trimmed.endsWith(".md") ? trimmed : `${trimmed}.md`;
  return createNode(projectId, spaceId, parentId, fileName, "document", content);
}

/** Starter tree for a newly created document space. */
export function createInitialDocumentNodes(projectId: string, spaceId: string): DocumentNode[] {
  const drafts = createDocumentFolder(projectId, spaceId, null, "Drafts");
  const welcome = createDocumentFile(
    projectId,
    spaceId,
    drafts.id,
    "Welcome.md",
    "# Welcome\n\nDocument spaces use a folder structure instead of the canvas. Create folders and documents from the toolbar.",
  );
  return [drafts, welcome];
}

export function uniqueFolderName(existing: DocumentNode[], parentId: string | null): string {
  const siblings = existing.filter((n) => n.parentId === parentId && n.kind === "folder");
  const taken = new Set(siblings.map((s) => s.name.toLowerCase()));
  if (!taken.has("new folder")) return "New Folder";
  let index = 2;
  let name = `New Folder ${index}`;
  while (taken.has(name.toLowerCase())) {
    index += 1;
    name = `New Folder ${index}`;
  }
  return name;
}

export function resolveFolderNameOnSave(
  siblings: DocumentNode[],
  parentId: string | null,
  proposedName: string,
): string {
  const trimmed = proposedName.trim();
  if (trimmed) return trimmed;
  return uniqueFolderName(siblings, parentId);
}

export function normalizeDocumentFileName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Untitled.md";
  return trimmed.endsWith(".md") ? trimmed : `${trimmed}.md`;
}

export function updateDocumentMetadataRecord(
  node: DocumentNode,
  patch: DocumentMetadataPatch,
): DocumentNode {
  const next: DocumentNode = { ...node, updatedAt: nowIso() };
  if (patch.summary !== undefined) {
    next.summary = patch.summary.trim() || undefined;
  }
  if (patch.tags !== undefined) {
    const tags = normalizeDocumentTags(patch.tags);
    next.tags = tags.length > 0 ? tags : undefined;
  }
  if (patch.status !== undefined) {
    next.status = patch.status;
  }
  return next;
}

export function renameDocumentNode(node: DocumentNode, name: string): DocumentNode {
  const trimmed = name.trim();
  if (!trimmed) return node;
  const nextName =
    node.kind === "document" ? normalizeDocumentFileName(trimmed) : trimmed;
  return { ...node, name: nextName, updatedAt: nowIso() };
}

/** Strip `.md` for display in the UI; storage keeps the full filename. */
export function displayDocumentName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".md")) return name.slice(0, -3);
  return name;
}

export function uniqueDocumentName(existing: DocumentNode[], parentId: string | null): string {
  const siblings = existing.filter((n) => n.parentId === parentId && n.kind === "document");
  const taken = new Set(siblings.map((s) => s.name.toLowerCase()));
  let index = siblings.length + 1;
  let name = index === 1 ? "Untitled.md" : `Untitled ${index}.md`;
  while (taken.has(name.toLowerCase())) {
    index += 1;
    name = `Untitled ${index}.md`;
  }
  return name;
}
