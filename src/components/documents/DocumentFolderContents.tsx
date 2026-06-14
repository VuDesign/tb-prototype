import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { FilePlus, FileText, Folder, FolderPlus, List, Search, SquareStack } from "lucide-react";

import { DocumentContentPreview } from "@/components/documents/DocumentContentPreview";
import { DocumentNodeMoreMenu } from "@/components/documents/DocumentNodeMoreMenu";
import { DocumentSpaceEmptyState } from "@/components/documents/DocumentSpaceEmptyState";
import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getChildDocuments,
  searchDocumentsInSpace,
  type DocumentSearchResult,
} from "@/lib/document-tree";
import { displayDocumentName } from "@/services/document-service";
import { cn } from "@/lib/utils";
import type { DocumentNode } from "@/types/workspace";

type DocumentListView = "list" | "thumbnail";

type DocumentFolderContentsProps = {
  nodes: DocumentNode[];
  spaceId: string;
  folderId: string | null;
  activeDocumentId: string | null;
  onOpenFolder: (folderId: string) => void;
  onOpenDocument: (documentId: string) => void;
  onCreateFolder?: () => void;
  onCreateDocument?: () => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  pendingRenameNodeId?: string | null;
  className?: string;
};

const VIEW_OPTIONS: {
  id: DocumentListView;
  label: string;
  icon: typeof List;
}[] = [
  { id: "list", label: "List view", icon: List },
  { id: "thumbnail", label: "Thumbnail view", icon: SquareStack },
];

const VIEW_PREF_KEY = "tb-document-list-view";

function readViewPreference(): DocumentListView {
  try {
    const stored = localStorage.getItem(VIEW_PREF_KEY);
    if (stored === "list" || stored === "thumbnail") return stored;
  } catch {
    // ignore
  }
  return "thumbnail";
}

export function DocumentFolderContents({
  nodes,
  spaceId,
  folderId,
  activeDocumentId,
  onOpenFolder,
  onOpenDocument,
  onCreateFolder,
  onCreateDocument,
  onRenameNode,
  onDeleteNode,
  pendingRenameNodeId,
  className,
}: DocumentFolderContentsProps) {
  const [view, setView] = useState<DocumentListView>(readViewPreference);
  const [searchQuery, setSearchQuery] = useState("");
  const children = getChildDocuments(nodes, spaceId, folderId);
  const spaceIsEmpty = nodes.length === 0;
  const isGlobalSearch = searchQuery.trim().length > 0;

  const searchResults = useMemo(
    () => (isGlobalSearch ? searchDocumentsInSpace(nodes, spaceId, searchQuery) : []),
    [isGlobalSearch, nodes, searchQuery, spaceId],
  );

  const handleViewChange = (nextView: DocumentListView) => {
    setView(nextView);
    try {
      localStorage.setItem(VIEW_PREF_KEY, nextView);
    } catch {
      // ignore
    }
  };

  const toolbar = (
    <DocumentListViewToolbar
      view={view}
      onViewChange={handleViewChange}
      searchQuery={searchQuery}
      onSearchQueryChange={setSearchQuery}
      searchScope={isGlobalSearch ? "space" : "folder"}
    />
  );

  if (isGlobalSearch) {
    return (
      <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
        {toolbar}
        {searchResults.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-sm text-muted-foreground">No documents match your search.</p>
          </div>
        ) : (
          <DocumentSearchResults
            results={searchResults}
            activeDocumentId={activeDocumentId}
            onOpenFolder={onOpenFolder}
            onOpenDocument={onOpenDocument}
            onRenameNode={onRenameNode}
            onDeleteNode={onDeleteNode}
            pendingRenameNodeId={pendingRenameNodeId}
          />
        )}
      </div>
    );
  }

  if (children.length === 0) {
    if (folderId === null && spaceIsEmpty && onCreateFolder && onCreateDocument) {
      return (
        <div className={cn("flex flex-1 flex-col", className)}>
          <DocumentSpaceEmptyState
            onCreateFolder={onCreateFolder}
            onCreateDocument={onCreateDocument}
          />
        </div>
      );
    }

    return (
      <div className={cn("flex flex-1 flex-col", className)}>
        {toolbar}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-sm text-muted-foreground">This folder is empty.</p>
          {onCreateFolder && onCreateDocument ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" onClick={onCreateDocument}>
                <FilePlus className="size-4" />
                New document
              </Button>
              <Button type="button" variant="outline" onClick={onCreateFolder}>
                <FolderPlus className="size-4" />
                New folder
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      {toolbar}
      <DocumentList
        view={view}
        nodes={children}
        activeDocumentId={activeDocumentId}
        onOpenFolder={onOpenFolder}
        onOpenDocument={onOpenDocument}
        onRenameNode={onRenameNode}
        onDeleteNode={onDeleteNode}
        pendingRenameNodeId={pendingRenameNodeId}
      />
    </div>
  );
}

function DocumentListViewToolbar({
  view,
  onViewChange,
  searchQuery,
  onSearchQueryChange,
  searchScope,
}: {
  view: DocumentListView;
  onViewChange: (view: DocumentListView) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  searchScope: "folder" | "space";
}) {
  return (
    <div
      className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b bg-white px-4"
      role="toolbar"
      aria-label="Document list view"
    >
      <div className="flex min-w-0 items-center justify-start">
        <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5">
          {VIEW_OPTIONS.map(({ id, label, icon: Icon }) => {
            const isActive = view === id;
            return (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={isActive}
                title={label}
                onClick={() => onViewChange(id)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-[6px] text-muted-foreground transition-colors",
                  "hover:bg-muted hover:text-foreground",
                  isActive && "bg-muted text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative w-[260px] justify-self-center">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder={
            searchScope === "space" ? "Searching entire space…" : "Search in space…"
          }
          aria-label="Search documents"
          className="h-9 w-full rounded-input bg-muted/40 pl-9 shadow-none"
        />
      </div>

      <div aria-hidden className="min-w-0" />
    </div>
  );
}

function formatSearchPath(breadcrumb: DocumentNode[]): string {
  if (breadcrumb.length <= 1) return "Documents";
  return breadcrumb
    .slice(0, -1)
    .map((node) =>
      node.kind === "document" ? displayDocumentName(node.name) : node.name,
    )
    .join(" / ");
}

function DocumentSearchResults({
  results,
  activeDocumentId,
  onOpenFolder,
  onOpenDocument,
  onRenameNode,
  onDeleteNode,
  pendingRenameNodeId,
}: {
  results: DocumentSearchResult[];
  activeDocumentId: string | null;
  onOpenFolder: (folderId: string) => void;
  onOpenDocument: (documentId: string) => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  pendingRenameNodeId?: string | null;
}) {
  return (
    <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
      {results.map(({ node, breadcrumb }) => (
        <li key={node.id}>
          <DocumentListItem
            node={node}
            variant="list"
            isActive={activeDocumentId === node.id}
            onOpenFolder={onOpenFolder}
            onOpenDocument={onOpenDocument}
            onRenameNode={onRenameNode}
            onDeleteNode={onDeleteNode}
            isPendingRename={node.id === pendingRenameNodeId}
            pathLabel={formatSearchPath(breadcrumb)}
          />
        </li>
      ))}
    </ul>
  );
}

function DocumentList({
  view,
  nodes,
  activeDocumentId,
  onOpenFolder,
  onOpenDocument,
  onRenameNode,
  onDeleteNode,
  pendingRenameNodeId,
}: {
  view: DocumentListView;
  nodes: DocumentNode[];
  activeDocumentId: string | null;
  onOpenFolder: (folderId: string) => void;
  onOpenDocument: (documentId: string) => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  pendingRenameNodeId?: string | null;
}) {
  if (view === "list") {
    return (
      <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {nodes.map((node) => (
          <li key={node.id}>
            <DocumentListItem
              node={node}
              variant="list"
              isActive={activeDocumentId === node.id}
              onOpenFolder={onOpenFolder}
              onOpenDocument={onOpenDocument}
              onRenameNode={onRenameNode}
              onDeleteNode={onDeleteNode}
              isPendingRename={node.id === pendingRenameNodeId}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="grid min-h-0 flex-1 auto-rows-min content-start items-start gap-3 overflow-y-auto p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {nodes.map((node) => (
        <li key={node.id} className="h-[360px] w-full">
          <DocumentListItem
            node={node}
            variant="thumbnail"
            isActive={activeDocumentId === node.id}
            onOpenFolder={onOpenFolder}
            onOpenDocument={onOpenDocument}
            onRenameNode={onRenameNode}
            onDeleteNode={onDeleteNode}
            isPendingRename={node.id === pendingRenameNodeId}
          />
        </li>
      ))}
    </ul>
  );
}

function DocumentListItem({
  node,
  variant,
  isActive,
  onOpenFolder,
  onOpenDocument,
  onRenameNode,
  onDeleteNode,
  isPendingRename,
  pathLabel,
}: {
  node: DocumentNode;
  variant: DocumentListView;
  isActive: boolean;
  onOpenFolder: (folderId: string) => void;
  onOpenDocument: (documentId: string) => void;
  onRenameNode?: (nodeId: string, name: string) => void;
  onDeleteNode?: (nodeId: string) => void;
  isPendingRename?: boolean;
  pathLabel?: string;
}) {
  const isFolder = node.kind === "folder";
  const Icon = isFolder ? Folder : FileText;
  const [renameTrigger, setRenameTrigger] = useState(0);

  useEffect(() => {
    if (isPendingRename) setRenameTrigger((count) => count + 1);
  }, [isPendingRename]);

  const handleOpen = () => {
    if (isFolder) onOpenFolder(node.id);
    else onOpenDocument(node.id);
  };

  const handleKeyOpen = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpen();
    }
  };

  const displayName =
    node.kind === "document" ? displayDocumentName(node.name) : node.name;

  const nameLabel =
    onRenameNode ? (
      <SidebarInlineRename
        value={node.name}
        onSave={(name) => onRenameNode(node.id, name)}
        editTrigger={renameTrigger}
        className="truncate text-sm font-medium leading-tight"
        inputClassName="text-sm font-medium leading-tight"
      />
    ) : (
      <p className="truncate text-sm font-medium leading-tight">{displayName}</p>
    );

  const showMenu = Boolean(onRenameNode || onDeleteNode);

  if (variant === "thumbnail") {
    const updatedLabel = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(node.updatedAt));

    return (
      <div
        className={cn(
          "flex h-full w-full min-w-0 flex-col overflow-hidden rounded-lg border border-border/80 bg-white text-left shadow-sm transition-colors",
          "hover:border-border hover:shadow-md",
          isActive && "border-primary/30 ring-1 ring-primary/20",
        )}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpen}
          onKeyDown={handleKeyOpen}
          className="flex h-full min-h-0 flex-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <DocumentContentPreview
            kind={node.kind}
            content={node.kind === "document" ? node.content : undefined}
          />
        </div>
        <div className="flex shrink-0 min-w-0 items-center gap-2 border-t border-border/60 px-2.5 py-2">
          <Icon
            className={cn(
              "size-4 shrink-0",
              isFolder ? "text-muted-foreground" : "text-primary",
            )}
          />
          <div
            role="button"
            tabIndex={0}
            onClick={handleOpen}
            onKeyDown={handleKeyOpen}
            className="min-w-0 flex-1 cursor-pointer outline-none"
          >
            {nameLabel}
            <p className="truncate text-xs text-muted-foreground">
              {pathLabel ?? updatedLabel}
            </p>
          </div>
          {showMenu ? (
            <DocumentNodeMoreMenu
              onRename={onRenameNode ? () => setRenameTrigger((count) => count + 1) : undefined}
              onDelete={onDeleteNode ? () => onDeleteNode(node.id) : undefined}
            />
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div
        className={cn(
          "group/doc-list-item flex w-full min-w-0 items-center gap-2 rounded-lg border border-transparent px-2 py-1 transition-colors",
          "hover:border-border hover:bg-muted/50",
          isActive && "border-border bg-muted/60",
        )}
      >
        <button
          type="button"
          onClick={handleOpen}
          className="flex min-w-0 flex-1 items-center gap-3 px-1 py-1 text-left"
        >
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            {onRenameNode ? (
              <SidebarInlineRename
                value={node.name}
                onSave={(name) => onRenameNode(node.id, name)}
                editTrigger={renameTrigger}
                className="min-w-0 flex-1 truncate text-sm font-medium"
              />
            ) : (
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{displayName}</span>
            )}
            {pathLabel ? (
              <p className="truncate text-xs text-muted-foreground">{pathLabel}</p>
            ) : null}
          </div>
        </button>
        {showMenu ? (
          <DocumentNodeMoreMenu
            onRename={onRenameNode ? () => setRenameTrigger((count) => count + 1) : undefined}
            onDelete={onDeleteNode ? () => onDeleteNode(node.id) : undefined}
          />
        ) : null}
      </div>
    );
  }

  return null;
}
