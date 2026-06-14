import { useEffect, useState } from "react";
import { ChevronRight, FileText, Folder, FolderOpen, Trash2 } from "lucide-react";

import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { Button } from "@/components/ui/button";
import { buildDocumentTree, getAncestorFolderIds, type DocumentTreeNode } from "@/lib/document-tree";
import { displayDocumentName } from "@/services/document-service";
import { cn } from "@/lib/utils";
import type { DocumentNode } from "@/types/workspace";

type DocumentTreeProps = {
  nodes: DocumentNode[];
  spaceId: string;
  activeDocumentId: string | null;
  onSelectDocument: (documentId: string) => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  className?: string;
  /** Compact rows for sidebar use. */
  dense?: boolean;
};

function TreeRow({
  node,
  depth,
  activeDocumentId,
  expandedFolderIds,
  onToggleFolder,
  onSelectDocument,
  onRenameNode,
  onDeleteNode,
  dense,
}: {
  node: DocumentTreeNode;
  depth: number;
  activeDocumentId: string | null;
  expandedFolderIds: Set<string>;
  onToggleFolder: (folderId: string) => void;
  onSelectDocument: (documentId: string) => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  dense?: boolean;
}) {
  const isFolder = node.kind === "folder";
  const isExpanded = isFolder && expandedFolderIds.has(node.id);
  const isActive = activeDocumentId === node.id;
  const Icon = isFolder ? (isExpanded ? FolderOpen : Folder) : FileText;
  const rowDense = dense;
  const displayName =
    node.kind === "document" ? displayDocumentName(node.name) : node.name;

  const openNode = () => {
    if (isFolder && !isExpanded) {
      onToggleFolder(node.id);
    }
    onSelectDocument(node.id);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        data-active={isActive || undefined}
        className={cn(
          "group/doc-row relative flex h-8 w-full min-w-0 cursor-pointer items-center gap-0 pr-1 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring",
          rowDense ? "text-xs" : "text-sm",
          isActive
            ? "bg-gradient-to-r from-primary/10 to-white font-medium text-foreground before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
            : "text-sidebar-foreground hover:bg-sidebar-accent/45",
        )}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
        onClick={openNode}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openNode();
          }
        }}
      >
        {isFolder ? (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-8 shrink-0", rowDense && "size-7")}
              aria-label={isExpanded ? "Collapse folder" : "Expand folder"}
              aria-expanded={isExpanded}
              onClick={(event) => {
                event.stopPropagation();
                onToggleFolder(node.id);
              }}
            >
              <ChevronRight
                className={cn(
                  "size-4 text-muted-foreground transition-transform",
                  isExpanded && "rotate-90",
                  isActive && "text-foreground",
                )}
                aria-hidden
              />
            </Button>
          </div>
        ) : null}

        <div
          className={cn(
            "flex h-8 min-w-0 flex-1 items-center gap-2 px-1.5",
            rowDense ? "text-xs" : "text-sm",
          )}
        >
          <Icon
            className={cn(
              "shrink-0 text-muted-foreground transition-colors",
              rowDense ? "size-3.5" : "size-4",
              isActive && (isFolder ? "text-foreground" : "text-primary"),
            )}
          />
          {onRenameNode ? (
            <SidebarInlineRename
              value={node.name}
              onSave={(name) => onRenameNode(node.id, name)}
              className="min-w-0 flex-1 normal-case"
              inputClassName={rowDense ? "text-xs" : "text-sm"}
              interactive={false}
            />
          ) : (
            <span className="min-w-0 flex-1 truncate">{displayName}</span>
          )}
        </div>

        {onDeleteNode ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 shrink-0 opacity-0 group-hover/doc-row:opacity-100",
              rowDense && "h-7 w-7",
            )}
            aria-label={`Delete ${node.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onDeleteNode(node.id);
            }}
          >
            <Trash2 className={rowDense ? "size-3" : "size-3.5"} />
          </Button>
        ) : null}
      </div>
      {isFolder && isExpanded
        ? node.children.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              activeDocumentId={activeDocumentId}
              expandedFolderIds={expandedFolderIds}
              onToggleFolder={onToggleFolder}
              onSelectDocument={onSelectDocument}
              onRenameNode={onRenameNode}
              onDeleteNode={onDeleteNode}
              dense={dense}
            />
          ))
        : null}
    </>
  );
}

export function DocumentTree({
  nodes,
  spaceId,
  activeDocumentId,
  onSelectDocument,
  onRenameNode,
  onDeleteNode,
  className,
  dense = false,
}: DocumentTreeProps) {
  const tree = buildDocumentTree(nodes, spaceId);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const node of nodes) {
      if (node.kind === "folder") initial.add(node.id);
    }
    return initial;
  });

  const toggleFolder = (folderId: string) => {
    setExpandedFolderIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  useEffect(() => {
    if (!activeDocumentId) return;
    const ancestors = getAncestorFolderIds(nodes, activeDocumentId);
    if (ancestors.length === 0) return;
    setExpandedFolderIds((prev) => {
      const next = new Set(prev);
      for (const id of ancestors) next.add(id);
      return next;
    });
  }, [activeDocumentId, nodes]);

  if (tree.length === 0) {
    return (
      <p className={cn("px-2 text-muted-foreground", dense ? "text-xs" : "text-sm", className)}>
        No folders yet. Create a folder or document to get started.
      </p>
    );
  }

  return (
    <div className={cn("w-full min-w-0", className)}>
      {tree.map((node) => (
        <TreeRow
          key={node.id}
          node={node}
          depth={0}
          activeDocumentId={activeDocumentId}
          expandedFolderIds={expandedFolderIds}
          onToggleFolder={toggleFolder}
          onSelectDocument={onSelectDocument}
          onRenameNode={onRenameNode}
          onDeleteNode={onDeleteNode}
          dense={dense}
        />
      ))}
    </div>
  );
}
