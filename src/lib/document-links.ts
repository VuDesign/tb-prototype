import { configureProjectEntityLinkElement } from "@/lib/project-entity-link-editor";
import {
  buildProjectEntityLinkTargets,
  filterProjectEntityLinkTargets,
  formatProjectEntitySuggestionLabel,
  isInternalProjectLink,
  parseProjectEntityLink,
  type ProjectEntityLinkTarget,
} from "@/lib/project-entity-links";
import type { DocumentNode, Space } from "@/types/workspace";

/** @deprecated Use ProjectEntityLinkTarget */
export type DocumentLinkTarget = ProjectEntityLinkTarget;

export type ParsedDocumentNodeLink = {
  projectId: string;
  spaceId: string;
  nodeId: string;
};

export function parseDocumentNodeLink(href: string): ParsedDocumentNodeLink | null {
  const parsed = parseProjectEntityLink(href);
  if (!parsed || parsed.type !== "document") return null;
  return {
    projectId: parsed.projectId,
    spaceId: parsed.spaceId,
    nodeId: parsed.nodeId,
  };
}

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function formatDocumentLinkSuggestionLabel(target: ProjectEntityLinkTarget): string {
  return formatProjectEntitySuggestionLabel(target);
}

export function filterDocumentLinkTargets(
  targets: ProjectEntityLinkTarget[],
  query: string,
  limit = 8,
): ProjectEntityLinkTarget[] {
  if (!query.trim()) return targets.slice(0, limit);
  return filterProjectEntityLinkTargets(targets, query, limit);
}

export function buildDocumentLinkTargets(
  projectId: string,
  spaces: Space[],
  documents: DocumentNode[],
  excludeNodeId?: string,
): ProjectEntityLinkTarget[] {
  return buildProjectEntityLinkTargets(projectId, spaces, documents, excludeNodeId);
}

export function cloneSelectionRange(): Range | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  return selection.getRangeAt(0).cloneRange();
}

export function restoreSelectionRange(range: Range | null): void {
  if (!range) return;
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

export function getAnchorAncestor(node: Node | null): HTMLAnchorElement | null {
  if (!node) return null;
  let current: Node | null = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (current instanceof HTMLElement) {
    if (current.tagName === "A") return current as HTMLAnchorElement;
    current = current.parentElement;
  }
  return null;
}

export function getLinkSelectionContext(): { url: string; text: string } {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return { url: "", text: "" };
  }

  const range = selection.getRangeAt(0);
  const anchor = getAnchorAncestor(range.commonAncestorContainer);
  if (anchor) {
    return { url: anchor.getAttribute("href") ?? "", text: anchor.textContent ?? "" };
  }

  if (!selection.isCollapsed) {
    return { url: "", text: selection.toString() };
  }

  return { url: "", text: "" };
}

export function configureLinkElement(anchor: HTMLAnchorElement, url: string): void {
  configureProjectEntityLinkElement(anchor, url);
}

export function applyLinkAtRange(range: Range, rawUrl: string, text?: string): boolean {
  const url = isInternalProjectLink(rawUrl) ? rawUrl.trim() : normalizeExternalUrl(rawUrl);
  if (!url) return false;

  const selection = window.getSelection();
  if (!selection) return false;

  selection.removeAllRanges();
  selection.addRange(range);

  const existingAnchor = getAnchorAncestor(range.commonAncestorContainer);
  if (existingAnchor && range.intersectsNode(existingAnchor)) {
    configureLinkElement(existingAnchor, url);
    if (text?.trim()) existingAnchor.textContent = text.trim();
    return true;
  }

  if (range.collapsed) {
    const link = document.createElement("a");
    configureLinkElement(link, url);
    link.textContent = text?.trim() || url;
    range.insertNode(link);

    selection.removeAllRanges();
    const after = document.createRange();
    after.setStartAfter(link);
    after.collapse(true);
    selection.addRange(after);
    return true;
  }

  document.execCommand("createLink", false, url);
  const createdAnchor = getAnchorAncestor(selection.getRangeAt(0).commonAncestorContainer);
  if (createdAnchor) {
    configureLinkElement(createdAnchor, url);
    if (text?.trim()) createdAnchor.textContent = text.trim();
  }

  return true;
}

export function selectionIsInsideLink(): boolean {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;
  return Boolean(getAnchorAncestor(selection.getRangeAt(0).commonAncestorContainer));
}

export function getLinkAtSelection(): HTMLAnchorElement | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  return (
    getAnchorAncestor(range.startContainer) ??
    getAnchorAncestor(range.endContainer) ??
    getAnchorAncestor(range.commonAncestorContainer)
  );
}

export function removeLinkAtSelection(): boolean {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;

  const anchor = getLinkAtSelection();
  if (!anchor) return false;

  if (document.queryCommandSupported("unlink") && document.execCommand("unlink")) {
    return true;
  }

  const text = anchor.textContent ?? "";
  const parent = anchor.parentNode;
  if (!parent) return false;

  const textNode = document.createTextNode(text);
  parent.replaceChild(textNode, anchor);
  parent.normalize();

  const nextRange = document.createRange();
  nextRange.selectNodeContents(textNode);
  nextRange.collapse(false);
  selection.removeAllRanges();
  selection.addRange(nextRange);

  return true;
}
