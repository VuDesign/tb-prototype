import { isInternalProjectLink } from "@/lib/project-entity-links";

export function configureProjectEntityLinkElement(
  anchor: HTMLAnchorElement,
  url: string,
): void {
  anchor.href = url;
  if (isInternalProjectLink(url)) {
    anchor.removeAttribute("target");
    anchor.removeAttribute("rel");
    anchor.dataset.tbProjectLink = "true";
    anchor.removeAttribute("data-tb-document-link");
  } else {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.removeAttribute("data-tb-project-link");
    anchor.removeAttribute("data-tb-document-link");
  }
}
