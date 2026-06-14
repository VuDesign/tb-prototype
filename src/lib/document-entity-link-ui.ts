import { configureProjectEntityLinkElement } from "@/lib/project-entity-link-editor";
import type { ProjectEntityKind, ProjectEntityLinkTarget } from "@/lib/project-entity-links";

export const DOC_ENTITY_LINK_SELECTOR = "a[data-tb-project-link]";
export const DOC_ENTITY_LINK_CLASS = "doc-entity-link";

const ENTITY_KIND_CLASS: Record<ProjectEntityKind, string> = {
  document: "doc-entity-link--document",
  folder: "doc-entity-link--folder",
  space: "doc-entity-link--space",
  component: "doc-entity-link--component",
};

export function resolveEntityLinkTarget(
  href: string,
  targets: ProjectEntityLinkTarget[],
): ProjectEntityLinkTarget | null {
  const normalized = href.trim();
  return targets.find((target) => target.href === normalized) ?? null;
}

export function getEntityLinkKindFromAnchor(
  anchor: HTMLAnchorElement,
): ProjectEntityKind | null {
  const kind = anchor.dataset.tbEntityKind;
  if (
    kind === "document" ||
    kind === "folder" ||
    kind === "space" ||
    kind === "component"
  ) {
    return kind;
  }
  return null;
}

function applyEntityLinkChipClasses(
  anchor: HTMLAnchorElement,
  kind: ProjectEntityKind | null,
): void {
  anchor.classList.add(DOC_ENTITY_LINK_CLASS);
  Object.values(ENTITY_KIND_CLASS).forEach((className) => {
    anchor.classList.remove(className);
  });
  if (kind) {
    anchor.classList.add(ENTITY_KIND_CLASS[kind]);
    anchor.dataset.tbEntityKind = kind;
  } else {
    delete anchor.dataset.tbEntityKind;
  }
}

export function applyProjectEntityLinkAppearance(
  anchor: HTMLAnchorElement,
  href: string,
  target?: ProjectEntityLinkTarget | null,
): void {
  configureProjectEntityLinkElement(anchor, href);
  if (!anchor.hasAttribute("data-tb-project-link")) return;

  const kind = target?.kind ?? getEntityLinkKindFromAnchor(anchor);
  applyEntityLinkChipClasses(anchor, kind);
}

export function ensureEntityLinksInEditor(
  root: HTMLElement,
  targets: ProjectEntityLinkTarget[],
): void {
  root.querySelectorAll<HTMLAnchorElement>(DOC_ENTITY_LINK_SELECTOR).forEach((anchor) => {
    const href = anchor.getAttribute("href") ?? "";
    const resolved = resolveEntityLinkTarget(href, targets);
    applyProjectEntityLinkAppearance(anchor, href, resolved);
  });
}

export function getProjectEntityLinkFromNode(
  node: EventTarget | Node | null,
): HTMLAnchorElement | null {
  if (!(node instanceof Element)) return null;
  const anchor = node.closest<HTMLAnchorElement>(DOC_ENTITY_LINK_SELECTOR);
  return anchor;
}
