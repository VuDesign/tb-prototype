import { createPortal } from "react-dom";
import { Boxes, FileText, Folder, Layers } from "lucide-react";

import type { EntityLinkHover } from "@/hooks/use-document-entity-link-hover";
import {
  formatProjectEntityKindLabel,
  type ProjectEntityKind,
} from "@/lib/project-entity-links";

const KIND_ICONS: Record<ProjectEntityKind, typeof FileText> = {
  document: FileText,
  folder: Folder,
  space: Layers,
  component: Boxes,
};

type DocumentEntityLinkPopoverProps = {
  hover: EntityLinkHover | null;
};

export function DocumentEntityLinkPopover({ hover }: DocumentEntityLinkPopoverProps) {
  if (!hover) return null;

  const { target, displayText, rect } = hover;
  const kind = target?.kind ?? hover.anchor.dataset.tbEntityKind;
  const Icon =
    kind && kind in KIND_ICONS ? KIND_ICONS[kind as ProjectEntityKind] : FileText;

  const name = target?.name ?? (displayText || "Linked item");
  const kindLabel = target ? formatProjectEntityKindLabel(target.kind) : "Project link";
  const showPath =
    target &&
    (target.kind === "document" || target.kind === "folder") &&
    target.pathLabel !== target.spaceName;
  const showAlias = Boolean(target && displayText && displayText !== target.name);

  const top = rect.bottom + 6;
  const left = Math.min(Math.max(8, rect.left), window.innerWidth - 248);

  return createPortal(
    <div
      data-doc-entity-link-popover
      className="pointer-events-none fixed z-[210] w-[15rem] rounded-md border border-border bg-white p-3 shadow-lg"
      style={{ top, left }}
      role="tooltip"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
          <Icon className="size-3.5 text-muted-foreground" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {kindLabel}
            {target && target.kind !== "space" && target.kind !== "component"
              ? ` · ${target.spaceName}`
              : null}
          </p>
          {showPath ? (
            <p className="mt-1 truncate text-xs text-muted-foreground">{target.pathLabel}</p>
          ) : null}
          {showAlias ? (
            <p className="mt-1 truncate text-xs text-muted-foreground">
              Shown as &ldquo;{displayText}&rdquo;
            </p>
          ) : null}
          {!target ? (
            <p className="mt-1 text-xs text-amber-700">This link target could not be found.</p>
          ) : null}
          <p className="mt-2 text-[10px] text-muted-foreground/80">Click to open</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
