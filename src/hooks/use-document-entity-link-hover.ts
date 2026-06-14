import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import {
  getProjectEntityLinkFromNode,
  resolveEntityLinkTarget,
} from "@/lib/document-entity-link-ui";
import type { ProjectEntityLinkTarget } from "@/lib/project-entity-links";

export type EntityLinkHover = {
  anchor: HTMLAnchorElement;
  rect: DOMRect;
  target: ProjectEntityLinkTarget | null;
  displayText: string;
};

type UseDocumentEntityLinkHoverOptions = {
  editorRef: RefObject<HTMLDivElement | null>;
  scrollRootRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  linkTargets: ProjectEntityLinkTarget[];
};

function rectsEqual(a: DOMRect, b: DOMRect): boolean {
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

export function useDocumentEntityLinkHover({
  editorRef,
  scrollRootRef,
  enabled,
  linkTargets,
}: UseDocumentEntityLinkHoverOptions) {
  const [hover, setHover] = useState<EntityLinkHover | null>(null);
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const linkTargetsRef = useRef(linkTargets);
  linkTargetsRef.current = linkTargets;

  const refreshRect = useCallback(() => {
    setHover((current) => {
      if (!current?.anchor.isConnected) return null;
      const rect = current.anchor.getBoundingClientRect();
      if (rectsEqual(current.rect, rect)) return current;
      return { ...current, rect };
    });
  }, []);

  const clearHover = useCallback(() => {
    anchorRef.current = null;
    setHover(null);
  }, []);

  useEffect(() => {
    if (!enabled) {
      clearHover();
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;

    const handleMouseOver = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-doc-entity-link-popover]")) return;

      const anchor = getProjectEntityLinkFromNode(target);
      if (!anchor || !editor.contains(anchor)) {
        if (anchorRef.current) clearHover();
        return;
      }

      if (anchorRef.current === anchor) return;

      const href = anchor.getAttribute("href") ?? "";
      anchorRef.current = anchor;
      setHover({
        anchor,
        rect: anchor.getBoundingClientRect(),
        target: resolveEntityLinkTarget(href, linkTargetsRef.current),
        displayText: anchor.textContent?.trim() ?? "",
      });
    };

    const handleMouseLeave = (event: MouseEvent) => {
      const related = event.relatedTarget;
      if (related instanceof Element && related.closest("[data-doc-entity-link-popover]")) {
        return;
      }

      const stillOnLink =
        related instanceof Element &&
        editor.contains(related) &&
        getProjectEntityLinkFromNode(related) !== null;

      if (!stillOnLink) clearHover();
    };

    editor.addEventListener("mouseover", handleMouseOver);
    editor.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      editor.removeEventListener("mouseover", handleMouseOver);
      editor.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [clearHover, editorRef, enabled]);

  useEffect(() => {
    if (!hover) return;

    refreshRect();
    const scrollRoot = scrollRootRef.current;
    window.addEventListener("resize", refreshRect);
    scrollRoot?.addEventListener("scroll", refreshRect, { passive: true });

    return () => {
      window.removeEventListener("resize", refreshRect);
      scrollRoot?.removeEventListener("scroll", refreshRect);
    };
  }, [hover, refreshRect, scrollRootRef]);

  return { hover, clearHover };
}
