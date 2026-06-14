import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { FilePlus, FolderPlus, Settings } from "lucide-react";

import { SpaceDocumentBreadcrumb } from "@/components/layout/SpaceDocumentBreadcrumb";
import {
  projectOverviewPath,
  spacePath,
  spaceSettingsPath,
} from "@/lib/onboarding-routes";
import {
  getCaretViewportPosition,
  getTypingEntityLinkMatch,
  insertProjectEntityLinkAtRange,
} from "@/lib/document-link-suggestions";
import { ensureEntityLinksInEditor } from "@/lib/document-entity-link-ui";
import {
  applyLinkAtRange,
  buildDocumentLinkTargets,
  cloneSelectionRange,
  filterDocumentLinkTargets,
  getLinkSelectionContext,
  removeLinkAtSelection,
  restoreSelectionRange,
  selectionIsInsideLink,
} from "@/lib/document-links";
import type { ProjectEntityLinkTarget } from "@/lib/project-entity-links";
import { Button } from "@/components/ui/button";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  collectDescendantIds,
  getDocumentBreadcrumb,
} from "@/lib/document-tree";
import {
  tryApplyMarkdownBlockShortcut,
  tryApplyMarkdownHorizontalRule,
} from "@/lib/document-markdown-shortcuts";
import {
  ensureEditorSections,
  tryInsertSectionLineBreak,
  trySplitSectionOnEnter,
  wrapHtmlInSections,
} from "@/lib/document-sections";
import {
  applyRichTextFormat,
  getActiveRichTextFormats,
  type DocumentFormatAction,
} from "@/lib/document-editor-format";
import {
  applyFindHighlights,
  clearFindHighlights,
  sanitizeEditorHtmlForSave,
} from "@/lib/document-find";
import {
  collectDocumentOutline,
  scrollToDocumentHeading,
  type DocumentOutlineItem,
} from "@/lib/document-outline";
import { normalizeDocumentContent } from "@/lib/document-markdown";
import { generateDocumentSummary } from "@/lib/document-summary";
import {
  applyTableRowColumnAction,
  insertTableAtSelection,
  navigateTableCell,
  selectionIsInsideTable,
  type TableRowColumnAction,
} from "@/lib/document-table";
import {
  normalizeDocumentTags,
  resolveFolderNameOnSave,
  uniqueDocumentName,
} from "@/services/document-service";
import type { DocumentStatus } from "@/types/workspace";
import { useAppChrome } from "@/hooks/use-app-chrome";
import { useDocumentEditorHistory } from "@/hooks/use-document-editor-history";
import { useDocumentEntityLinkHover } from "@/hooks/use-document-entity-link-hover";
import { useDocumentImageDrop } from "@/hooks/use-document-image-drop";
import { useDocumentImageSelection } from "@/hooks/use-document-image-selection";
import { useDocumentTableHoverControls } from "@/hooks/use-document-table-hover-controls";
import { useDocumentSectionDrag } from "@/hooks/use-document-section-drag";
import type { Space } from "@/types/workspace";
import type { DocumentSaveStatus } from "@/components/documents/DocumentSaveIndicator";

import { OUTLINE_PREF_KEY, readOutlinePreference } from "@/components/documents/document-space/document-outline-prefs";
import type { DeleteTarget } from "@/components/documents/document-space/document-space-types";
import { documentMetadataMatches } from "@/components/documents/document-space/document-space-utils";
import type { DocumentEditorViewProps } from "@/components/documents/document-space/DocumentEditorView";
import type { DocumentFolderViewProps } from "@/components/documents/document-space/DocumentFolderView";

export type DocumentSpaceViewProps = {
  projectId: string;
  spaceId: string;
  space: Space;
};

export function useDocumentSpaceView({
  projectId,
  spaceId,
  space,
}: DocumentSpaceViewProps) {
  const {
    documents,
    getDocumentsForSpace,
    getDocument,
    createDocumentFolder,
    createDocumentFile,
    updateDocumentContent,
    updateDocumentMetadata,
    renameDocumentNode,
    deleteDocumentNode,
    getSpacesForProject,
  } = useWorkspace();
  const navigate = useNavigate();
  const { activeDocumentId, setActiveDocument, syncActiveSpace } = useSpaceCanvas();

  const spaceDocuments = useMemo(
    () => getDocumentsForSpace(spaceId),
    [documents, getDocumentsForSpace, spaceId],
  );

  const activeNode = activeDocumentId ? getDocument(activeDocumentId) : undefined;

  const linkTargets = useMemo(
    () =>
      buildDocumentLinkTargets(
        projectId,
        getSpacesForProject(projectId),
        documents,
        activeNode?.kind === "document" ? activeNode.id : undefined,
      ),
    [activeNode, documents, getSpacesForProject, projectId],
  );
  const [draftContent, setDraftContent] = useState("");
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftStatus, setDraftStatus] = useState<DocumentStatus>("draft");
  const [activeFormats, setActiveFormats] = useState<Set<DocumentFormatAction>>(
    () => new Set(),
  );
  const editorRef = useRef<HTMLDivElement>(null);
  const editorPageRef = useRef<HTMLDivElement>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const draftContentRef = useRef(draftContent);
  draftContentRef.current = draftContent;
  const draftTagsRef = useRef(draftTags);
  draftTagsRef.current = draftTags;
  const draftStatusRef = useRef(draftStatus);
  draftStatusRef.current = draftStatus;
  /** Gate editor + autosave until draft is loaded from the active document. */
  const [hydratedDocumentId, setHydratedDocumentId] = useState<string | null>(null);
  const [pendingRenameNodeId, setPendingRenameNodeId] = useState<string | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkDialogInitial, setLinkDialogInitial] = useState({ url: "", text: "" });
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findMatchIndex, setFindMatchIndex] = useState(0);
  const [findMatchCount, setFindMatchCount] = useState(0);
  const [outlineOpen, setOutlineOpen] = useState(readOutlinePreference);
  const [outlineItems, setOutlineItems] = useState<DocumentOutlineItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<DocumentSaveStatus>("saved");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [titleRenameTrigger, setTitleRenameTrigger] = useState(0);
  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [tableMenuPosition, setTableMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [tableActive, setTableActive] = useState(false);
  const [entitySuggestionsOpen, setEntitySuggestionsOpen] = useState(false);
  const [entityQuery, setEntityQuery] = useState("");
  const [entityPosition, setEntityPosition] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [entityActiveIndex, setEntityActiveIndex] = useState(0);
  const savedLinkRangeRef = useRef<Range | null>(null);
  const entityReplaceRangeRef = useRef<Range | null>(null);
  const editorHistory = useDocumentEditorHistory();
  const hydratedDocumentIdRef = useRef<string | null>(null);

  const browseFolderId =
    activeNode?.kind === "folder" ? activeNode.id : activeNode?.parentId ?? null;

  useEffect(() => {
    syncActiveSpace(spaceId);
  }, [spaceId, syncActiveSpace]);

  const saveDocumentContent = useCallback(
    (documentId: string, content: string) => {
      const saved = getDocument(documentId)?.content ?? "";
      if (content === saved) return;
      updateDocumentContent(documentId, content);
    },
    [getDocument, updateDocumentContent],
  );

  const saveDocumentMetadata = useCallback(
    (documentId: string) => {
      const saved = getDocument(documentId);
      const tags = normalizeDocumentTags(draftTagsRef.current);
      const status = draftStatusRef.current;
      if (documentMetadataMatches(saved, tags, status)) return;
      updateDocumentMetadata(documentId, { tags, status });
    },
    [getDocument, updateDocumentMetadata],
  );

  useEffect(() => {
    if (activeNode?.kind !== "document") {
      hydratedDocumentIdRef.current = null;
      setHydratedDocumentId(null);
      setDraftContent("");
      draftContentRef.current = "";
      setDraftTags([]);
      draftTagsRef.current = [];
      setDraftStatus("draft");
      draftStatusRef.current = "draft";
      return;
    }

    if (hydratedDocumentIdRef.current === activeNode.id) return;

    setFindOpen(false);
    setFindQuery("");
    setFindMatchIndex(0);
    setFindMatchCount(0);
    setOutlineOpen(false);
    setOutlineItems([]);
    setEntitySuggestionsOpen(false);
    setEntityQuery("");
    setEntityPosition(null);
    setEntityActiveIndex(0);
    entityReplaceRangeRef.current = null;

    hydratedDocumentIdRef.current = activeNode.id;
    const doc = getDocument(activeNode.id);
    const normalized = normalizeDocumentContent(doc?.content ?? "");
    setDraftContent(normalized);
    draftContentRef.current = normalized;
    setDraftTags(doc?.tags ?? []);
    draftTagsRef.current = doc?.tags ?? [];
    const status = doc?.status ?? "draft";
    setDraftStatus(status);
    draftStatusRef.current = status;
    editorHistory.reset(normalized);
    setHydratedDocumentId(activeNode.id);
    // Hydrate once per document id — do not reset when saved content updates elsewhere.
  }, [activeNode?.id, activeNode?.kind, getDocument, editorHistory]);

  useEffect(() => {
    if (activeNode?.kind !== "document" || hydratedDocumentId !== activeNode.id) return;

    const documentId = activeNode.id;
    const saved = getDocument(documentId);
    const contentDirty = draftContentRef.current !== (saved?.content ?? "");
    const metadataDirty = !documentMetadataMatches(
      saved,
      draftTagsRef.current,
      draftStatusRef.current,
    );
    if (contentDirty || metadataDirty) {
      setSaveStatus("unsaved");
    }

    const timeoutId = window.setTimeout(() => {
      const latest = getDocument(documentId);
      const nextContent = draftContentRef.current;
      const nextContentDirty = nextContent !== (latest?.content ?? "");
      const nextMetadataDirty = !documentMetadataMatches(
        latest,
        draftTagsRef.current,
        draftStatusRef.current,
      );

      if (!nextContentDirty && !nextMetadataDirty) {
        setSaveStatus("saved");
        return;
      }

      setSaveStatus("saving");
      if (nextContentDirty) saveDocumentContent(documentId, nextContent);
      if (nextMetadataDirty) saveDocumentMetadata(documentId);
      setSaveStatus("saved");
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [
    draftContent,
    draftTags,
    draftStatus,
    activeNode?.id,
    activeNode?.kind,
    getDocument,
    hydratedDocumentId,
    saveDocumentContent,
    saveDocumentMetadata,
  ]);

  useEffect(() => {
    if (activeNode?.kind !== "document") return;
    const documentId = activeNode.id;

    return () => {
      saveDocumentContent(documentId, draftContentRef.current);
      saveDocumentMetadata(documentId);
    };
  }, [activeNode?.id, activeNode?.kind, saveDocumentContent, saveDocumentMetadata]);

  useEffect(() => {
    if (activeNode?.kind !== "document" || hydratedDocumentId !== activeNode.id) return;

    const documentId = activeNode.id;
    const timeoutId = window.setTimeout(() => {
      const saved = getDocument(documentId);
      const generated = generateDocumentSummary(draftContentRef.current);
      const nextSummary = generated ?? undefined;
      const currentSummary = saved?.summary;
      if (nextSummary === currentSummary) return;
      if (!nextSummary && !currentSummary) return;
      updateDocumentMetadata(documentId, { summary: nextSummary ?? "" });
    }, 1200);

    return () => window.clearTimeout(timeoutId);
  }, [
    draftContent,
    activeNode?.id,
    activeNode?.kind,
    getDocument,
    hydratedDocumentId,
    updateDocumentMetadata,
  ]);

  const refreshActiveFormats = useCallback(() => {
    setActiveFormats(getActiveRichTextFormats());
  }, []);

  const refreshEntityLinkSuggestions = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) {
      setEntitySuggestionsOpen(false);
      return;
    }

    const match = getTypingEntityLinkMatch(editor);
    if (!match) {
      setEntitySuggestionsOpen(false);
      entityReplaceRangeRef.current = null;
      return;
    }

    const matches = filterDocumentLinkTargets(linkTargets, match.query);
    if (matches.length === 0) {
      setEntitySuggestionsOpen(false);
      entityReplaceRangeRef.current = null;
      return;
    }

    entityReplaceRangeRef.current = match.replaceRange;
    setEntityQuery(match.query);
    setEntityPosition(getCaretViewportPosition());
    setEntitySuggestionsOpen(true);
    setEntityActiveIndex(0);
  }, [linkTargets]);

  const handleEditorSelectionChange = useCallback(() => {
    refreshActiveFormats();
    refreshEntityLinkSuggestions();
    setTableActive(selectionIsInsideTable());
  }, [refreshActiveFormats, refreshEntityLinkSuggestions]);

  const breadcrumb = useMemo(
    () =>
      activeNode?.kind === "document"
        ? getDocumentBreadcrumb(spaceDocuments, activeNode.id)
        : activeNode?.kind === "folder"
          ? getDocumentBreadcrumb(spaceDocuments, activeNode.id)
          : [],
    [activeNode, spaceDocuments],
  );

  const createParentId =
    activeNode?.kind === "folder"
      ? activeNode.id
      : activeNode?.parentId ?? browseFolderId;

  const handleCreateFolder = useCallback(() => {
    const folder = createDocumentFolder(projectId, spaceId, createParentId, "");
    setPendingRenameNodeId(folder.id);
  }, [createDocumentFolder, createParentId, projectId, spaceId]);

  const handleRenameNode = useCallback(
    (nodeId: string, name: string) => {
      const node = getDocument(nodeId);
      if (!node) return;

      const siblings = spaceDocuments.filter((doc) => doc.id !== nodeId);
      const resolvedName =
        node.kind === "folder"
          ? resolveFolderNameOnSave(siblings, node.parentId, name)
          : name.trim() || uniqueDocumentName(siblings, node.parentId);

      renameDocumentNode(nodeId, resolvedName);
      setPendingRenameNodeId((current) => (current === nodeId ? null : current));
    },
    [getDocument, renameDocumentNode, spaceDocuments],
  );

  const confirmDeleteNode = useCallback(
    (nodeId: string) => {
      deleteDocumentNode(nodeId);
      if (activeDocumentId === nodeId) {
        setActiveDocument(null);
      }
      setPendingRenameNodeId((current) => (current === nodeId ? null : current));
    },
    [activeDocumentId, deleteDocumentNode, setActiveDocument],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const node = getDocument(nodeId);
      if (!node) return;

      const childCount =
        node.kind === "folder"
          ? collectDescendantIds(spaceDocuments, nodeId).size
          : 0;

      setDeleteTarget({
        id: nodeId,
        name: node.name,
        kind: node.kind,
        childCount,
      });
    },
    [getDocument, spaceDocuments],
  );

  const handleCreateDocument = useCallback(() => {
    const doc = createDocumentFile(projectId, spaceId, createParentId);
    setPendingRenameNodeId(doc.id);
    setTitleRenameTrigger((count) => count + 1);
    setActiveDocument(doc.id);
  }, [createDocumentFile, createParentId, projectId, setActiveDocument, spaceId]);

  const breadcrumbItems = useMemo(
    () => breadcrumb.map((node) => ({ id: node.id, name: node.name, kind: node.kind })),
    [breadcrumb],
  );

  const handleBreadcrumbBack = useCallback(() => {
    if (!activeNode) {
      navigate(projectOverviewPath(projectId));
      return;
    }
    if (breadcrumb.length <= 1) {
      setActiveDocument(null);
      return;
    }
    setActiveDocument(breadcrumb[breadcrumb.length - 2].id);
  }, [activeNode, breadcrumb, navigate, projectId, setActiveDocument]);

  const headerContent = useMemo(
    () => (
      <SpaceDocumentBreadcrumb
        spaceName={space.name}
        items={breadcrumbItems}
        onSpaceRoot={() => setActiveDocument(null)}
        onSelectItem={setActiveDocument}
        onBack={handleBreadcrumbBack}
      />
    ),
    [breadcrumbItems, handleBreadcrumbBack, setActiveDocument, space.name],
  );

  const headerEnd = useMemo(
    () => (
      <>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="New folder"
          onClick={handleCreateFolder}
        >
          <FolderPlus className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="New document"
          onClick={handleCreateDocument}
        >
          <FilePlus className="h-4 w-4" />
        </Button>
        <Button asChild variant="ghost" size="icon">
          <Link
            to={spaceSettingsPath(projectId, spaceId)}
            aria-label="Space settings"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </Button>
      </>
    ),
    [handleCreateDocument, handleCreateFolder, projectId, spaceId],
  );

  useAppChrome({
    headerContent,
    mainVariant: "canvas",
    headerEnd,
  });

  const handleOpenFolder = useCallback(
    (folderId: string) => setActiveDocument(folderId),
    [setActiveDocument],
  );

  const handleOpenDocument = useCallback(
    (documentId: string) => setActiveDocument(documentId),
    [setActiveDocument],
  );

  const applyEditorContent = useCallback(
    (html: string) => {
      const clean = sanitizeEditorHtmlForSave(html);
      const editor = editorRef.current;
      if (editor) {
        editor.innerHTML = wrapHtmlInSections(clean);
        ensureEntityLinksInEditor(editor, linkTargets);
      }
      setDraftContent(clean);
      draftContentRef.current = clean;
      refreshActiveFormats();
    },
    [linkTargets, refreshActiveFormats],
  );

  const handleEditorChange = useCallback(
    (html: string) => {
      const clean = sanitizeEditorHtmlForSave(html);
      setDraftContent(clean);
      draftContentRef.current = clean;
      editorHistory.recordChange(clean);
    },
    [editorHistory],
  );

  const refreshOutline = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    setOutlineItems(collectDocumentOutline(editor));
  }, []);

  useEffect(() => {
    if (!outlineOpen) return;
    refreshOutline();
  }, [draftContent, outlineOpen, refreshOutline]);

  useEffect(() => {
    if (!outlineOpen) return;

    const scrollRoot = editorScrollRef.current;
    const editor = editorRef.current;
    if (!scrollRoot || !editor) return;

    const updateActiveHeading = () => {
      const headings = editor.querySelectorAll<HTMLElement>("h1,h2,h3");
      const rootRect = scrollRoot.getBoundingClientRect();
      const threshold = rootRect.top + 120;

      let active: string | null = null;
      headings.forEach((heading) => {
        if (heading.getBoundingClientRect().top <= threshold) {
          active = heading.id;
        }
      });
      setActiveHeadingId(active);
    };

    updateActiveHeading();
    scrollRoot.addEventListener("scroll", updateActiveHeading, { passive: true });
    return () => scrollRoot.removeEventListener("scroll", updateActiveHeading);
  }, [draftContent, outlineOpen]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !findOpen) return;

    const result = applyFindHighlights(editor, findQuery, findMatchIndex);
    setFindMatchCount(result.matchCount);
    if (result.activeIndex !== findMatchIndex) {
      setFindMatchIndex(result.activeIndex);
    }
  }, [draftContent, findMatchIndex, findOpen, findQuery]);

  const handleOpenFind = useCallback(() => {
    setFindOpen(true);
  }, []);

  const handleCloseFind = useCallback(() => {
    const editor = editorRef.current;
    if (editor) clearFindHighlights(editor);
    setFindOpen(false);
    setFindQuery("");
    setFindMatchIndex(0);
    setFindMatchCount(0);
  }, []);

  const handleFindQueryChange = useCallback((query: string) => {
    setFindQuery(query);
    setFindMatchIndex(0);
  }, []);

  const handleFindNext = useCallback(() => {
    if (findMatchCount === 0) return;
    setFindMatchIndex((current) => (current + 1) % findMatchCount);
  }, [findMatchCount]);

  const handleFindPrevious = useCallback(() => {
    if (findMatchCount === 0) return;
    setFindMatchIndex((current) => (current - 1 + findMatchCount) % findMatchCount);
  }, [findMatchCount]);

  const handleToggleOutline = useCallback(() => {
    setOutlineOpen((current) => {
      const next = !current;
      try {
        localStorage.setItem(OUTLINE_PREF_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  /** Persist editor HTML without replacing the DOM — keeps selection/caret in place. */
  const syncEditorStateFromDom = useCallback(
    (recordImmediate = true) => {
      const editor = editorRef.current;
      if (!editor) return;
      ensureEditorSections(editor);
      const nextHtml = sanitizeEditorHtmlForSave(editor.innerHTML);
      if (recordImmediate) {
        editorHistory.flushPendingCommit();
        editorHistory.recordImmediate(nextHtml);
      } else {
        editorHistory.recordChange(nextHtml);
      }
      setDraftContent(nextHtml);
      draftContentRef.current = nextHtml;
    },
    [editorHistory],
  );

  const syncEditorFromDom = useCallback(() => {
    syncEditorStateFromDom(true);
  }, [syncEditorStateFromDom]);

  const syncAfterEditorShortcut = syncEditorStateFromDom;

  const { onEditorPointerDown } = useDocumentSectionDrag({
    editorRef,
    onReorder: syncEditorFromDom,
  });

  const documentEditorActive =
    activeNode?.kind === "document" && hydratedDocumentId === activeNode.id;

  const { imageDropActive, dropZoneProps } = useDocumentImageDrop({
    editorRef,
    dropZoneRef: editorPageRef,
    onInserted: syncEditorStateFromDom,
    enabled: documentEditorActive,
    mountKey: documentEditorActive ? activeNode.id : null,
  });

  const {
    overlayRect: selectedImageRect,
    fit: selectedImageFit,
    handleFitChange: handleSelectedImageFitChange,
    handleResizePointerDown: handleSelectedImageResize,
  } = useDocumentImageSelection({
    editorRef,
    scrollRootRef: editorScrollRef,
    enabled: documentEditorActive,
    onImageChange: syncEditorStateFromDom,
  });

  const {
    columnHover,
    rowHover,
    tableAddRow,
    tableAddColumn,
    openMenu: tableHoverMenu,
    setOpenMenu: setTableHoverMenu,
    handleAction: handleTableHoverAction,
    handleColumnColorChange: handleTableColumnColorChange,
    handleAddRowBelow: handleTableAddRowBelow,
    handleAddColumnRight: handleTableAddColumnRight,
    handleColumnResizePointerDown: handleTableColumnResize,
  } = useDocumentTableHoverControls({
    editorRef,
    scrollRootRef: editorScrollRef,
    enabled: documentEditorActive,
    onTableChange: syncEditorStateFromDom,
  });

  const { hover: entityLinkHover } = useDocumentEntityLinkHover({
    editorRef,
    scrollRootRef: editorScrollRef,
    enabled: documentEditorActive,
    linkTargets,
  });

  const handleInsertTable = useCallback(
    (rows: number, cols: number) => {
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      editorHistory.flushPendingCommit();
      insertTableAtSelection(rows, cols);
      syncEditorFromDom();
    },
    [editorHistory, syncEditorFromDom],
  );

  const handleTableAction = useCallback(
    (action: TableRowColumnAction) => {
      editorHistory.flushPendingCommit();
      if (applyTableRowColumnAction(action)) {
        syncEditorFromDom();
      }
    },
    [editorHistory, syncEditorFromDom],
  );

  const handleTableContextMenu = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!selectionIsInsideTable()) return;
      event.preventDefault();
      setTableMenuPosition({ top: event.clientY, left: event.clientX });
      setTableMenuOpen(true);
    },
    [],
  );

  const handleOutlineSelect = useCallback((headingId: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    scrollToDocumentHeading(editor, headingId);
  }, []);

  const entitySuggestions = useMemo(
    () => filterDocumentLinkTargets(linkTargets, entityQuery),
    [entityQuery, linkTargets],
  );

  const applyEntityLink = useCallback(
    (target: ProjectEntityLinkTarget) => {
      const range = entityReplaceRangeRef.current;
      if (!range) return;

      editorHistory.flushPendingCommit();
      const nextHtml = insertProjectEntityLinkAtRange(range, target, entityQuery);
      if (!nextHtml) return;

      const clean = sanitizeEditorHtmlForSave(nextHtml);
      editorHistory.recordImmediate(clean);
      applyEditorContent(clean);
      setEntitySuggestionsOpen(false);
      entityReplaceRangeRef.current = null;
    },
    [applyEditorContent, editorHistory, entityQuery],
  );

  const handleEditorKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;

      if (event.key === " " && editor && tryApplyMarkdownBlockShortcut(editor, " ")) {
        event.preventDefault();
        syncAfterEditorShortcut();
        return;
      }

      if (event.key === "Enter" && editor && event.shiftKey) {
        event.preventDefault();
        if (!selectionIsInsideTable()) {
          tryInsertSectionLineBreak(editor);
          syncAfterEditorShortcut();
        }
        return;
      }

      if (event.key === "Enter" && editor && !event.shiftKey) {
        if (tryApplyMarkdownHorizontalRule(editor)) {
          event.preventDefault();
          syncAfterEditorShortcut();
          return;
        }

        if (
          !(entitySuggestionsOpen && entitySuggestions.length > 0) &&
          trySplitSectionOnEnter(editor)
        ) {
          event.preventDefault();
          syncAfterEditorShortcut();
          return;
        }
      }

      if (
        event.key === "Tab" &&
        editor &&
        selectionIsInsideTable() &&
        !(entitySuggestionsOpen && entitySuggestions.length > 0)
      ) {
        event.preventDefault();
        navigateTableCell(event.shiftKey ? "previous" : "next");
        syncEditorFromDom();
        return;
      }

      if (!entitySuggestionsOpen || entitySuggestions.length === 0) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setEntityActiveIndex((current) => (current + 1) % entitySuggestions.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setEntityActiveIndex(
          (current) => (current - 1 + entitySuggestions.length) % entitySuggestions.length,
        );
        return;
      }

      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const target = entitySuggestions[entityActiveIndex];
        if (target) applyEntityLink(target);
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setEntitySuggestionsOpen(false);
        entityReplaceRangeRef.current = null;
      }
    },
    [
      applyEntityLink,
      entityActiveIndex,
      entitySuggestions,
      entitySuggestionsOpen,
      syncAfterEditorShortcut,
      syncEditorFromDom,
    ],
  );

  const handleUndo = useCallback(() => {
    const previous = editorHistory.undo();
    if (previous === null) return;
    applyEditorContent(previous);
  }, [applyEditorContent, editorHistory]);

  const handleRedo = useCallback(() => {
    const next = editorHistory.redo();
    if (next === null) return;
    applyEditorContent(next);
  }, [applyEditorContent, editorHistory]);

  const handleFormat = useCallback(
    (action: DocumentFormatAction) => {
      const editor = editorRef.current;
      if (!editor) return;
      editorHistory.flushPendingCommit();
      editor.focus();
      applyRichTextFormat(action);
      const nextHtml = sanitizeEditorHtmlForSave(editor.innerHTML);
      editorHistory.recordImmediate(nextHtml);
      applyEditorContent(nextHtml);
    },
    [applyEditorContent, editorHistory],
  );

  const handleOpenLinkDialog = useCallback(() => {
    const editor = editorRef.current;
    if (editor) editor.focus();
    savedLinkRangeRef.current = cloneSelectionRange();
    setLinkDialogInitial(getLinkSelectionContext());
    setLinkDialogOpen(true);
  }, []);

  const handleConfirmLink = useCallback(
    (url: string, text: string) => {
      const editor = editorRef.current;
      const range = savedLinkRangeRef.current;
      if (!editor || !range) return;

      editorHistory.flushPendingCommit();
      restoreSelectionRange(range);
      applyLinkAtRange(range, url, text);

      const nextHtml = sanitizeEditorHtmlForSave(editor.innerHTML);
      editorHistory.recordImmediate(nextHtml);
      applyEditorContent(nextHtml);
      savedLinkRangeRef.current = null;
    },
    [applyEditorContent, editorHistory],
  );

  const handleRemoveLink = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    if (!selectionIsInsideLink()) return;

    editorHistory.flushPendingCommit();
    removeLinkAtSelection();

    const nextHtml = sanitizeEditorHtmlForSave(editor.innerHTML);
    editorHistory.recordImmediate(nextHtml);
    applyEditorContent(nextHtml);
  }, [applyEditorContent, editorHistory]);

  const handleRemoveLinkFromDialog = useCallback(() => {
    const editor = editorRef.current;
    const range = savedLinkRangeRef.current;
    if (!editor || !range) return;

    editorHistory.flushPendingCommit();
    restoreSelectionRange(range);
    removeLinkAtSelection();

    const nextHtml = sanitizeEditorHtmlForSave(editor.innerHTML);
    editorHistory.recordImmediate(nextHtml);
    applyEditorContent(nextHtml);
    savedLinkRangeRef.current = null;
    setLinkDialogOpen(false);
  }, [applyEditorContent, editorHistory]);

  const handleProjectEntityLinkClick = useCallback(
    (link: { projectId: string; spaceId: string; nodeId?: string; href: string }) => {
      if (link.projectId !== projectId) {
        window.open(link.href, "_blank", "noopener,noreferrer");
        return;
      }

      if (link.nodeId) {
        if (link.spaceId !== spaceId) {
          navigate(spacePath(projectId, link.spaceId));
        }
        setActiveDocument(link.nodeId);
        return;
      }

      navigate(spacePath(projectId, link.spaceId));
    },
    [navigate, projectId, setActiveDocument, spaceId],
  );

  useEffect(() => {
    if (activeNode?.kind !== "document" || hydratedDocumentId !== activeNode.id) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod) return;

      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
        return;
      }

      if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (key === "k" && event.shiftKey) {
        event.preventDefault();
        handleRemoveLink();
        return;
      }

      if (key === "k") {
        event.preventDefault();
        handleOpenLinkDialog();
        return;
      }

      if (key === "f") {
        event.preventDefault();
        handleOpenFind();
        return;
      }

      if (key === "b") {
        event.preventDefault();
        handleFormat("bold");
        return;
      }

      if (key === "i") {
        event.preventDefault();
        handleFormat("italic");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeNode?.id,
    activeNode?.kind,
    handleFormat,
    handleOpenFind,
    handleOpenLinkDialog,
    handleRemoveLink,
    handleRedo,
    handleUndo,
    hydratedDocumentId,
  ]);

  useEffect(() => {
    if (pendingRenameNodeId && pendingRenameNodeId === activeNode?.id) {
      setTitleRenameTrigger((count) => count + 1);
    }
  }, [activeNode?.id, pendingRenameNodeId]);
  const editorViewProps: DocumentEditorViewProps | null =
    activeNode?.kind === "document" && hydratedDocumentId === activeNode.id
      ? {
          activeNode,
          getDocument,
          draftTags,
          draftStatus,
          titleRenameTrigger,
          draftContent,
          saveStatus,
          findOpen,
          findQuery,
          findMatchCount,
          findMatchIndex,
          outlineOpen,
          outlineItems,
          activeHeadingId,
          activeFormats,
          tableActive,
          imageDropActive,
          dropZoneProps,
          selectedImageRect,
          selectedImageFit,
          columnHover,
          rowHover,
          tableAddRow,
          tableAddColumn,
          tableHoverMenu,
          tableMenuOpen,
          tableMenuPosition,
          entitySuggestionsOpen,
          entityPosition,
          entitySuggestions,
          entityActiveIndex,
          entityLinkHover,
          linkDialogOpen,
          linkDialogInitial,
          linkTargets,
          deleteTarget,
          editorRef,
          editorPageRef,
          editorScrollRef,
          editorHistory,
          handleFormat,
          handleUndo,
          handleRedo,
          handleOpenLinkDialog,
          handleRemoveLink,
          handleOpenFind,
          handleToggleOutline,
          handleInsertTable,
          handleTableAction,
          handleFindQueryChange,
          handleFindNext,
          handleFindPrevious,
          handleCloseFind,
          handleRenameNode,
          setPendingRenameNodeId,
          setDraftTags,
          setDraftStatus,
          handleEditorChange,
          handleEditorSelectionChange,
          handleProjectEntityLinkClick,
          handleEditorKeyDown,
          refreshEntityLinkSuggestions,
          handleTableContextMenu,
          onEditorPointerDown,
          syncEditorStateFromDom,
          handleSelectedImageFitChange,
          handleSelectedImageResize,
          setTableHoverMenu,
          handleTableHoverAction,
          handleTableColumnColorChange,
          handleTableAddRowBelow,
          handleTableAddColumnRight,
          handleTableColumnResize,
          handleOutlineSelect,
          setTableMenuOpen,
          setTableMenuPosition,
          applyEntityLink,
          setEntityActiveIndex,
          setLinkDialogOpen,
          handleConfirmLink,
          handleRemoveLinkFromDialog,
          setDeleteTarget,
          confirmDeleteNode,
        }
      : null;

  const folderViewProps: DocumentFolderViewProps = {
    spaceDocuments,
    spaceId,
    browseFolderId,
    activeDocumentId,
    pendingRenameNodeId,
    deleteTarget,
    handleOpenFolder,
    handleOpenDocument,
    handleCreateFolder,
    handleCreateDocument,
    handleRenameNode,
    handleDeleteNode,
    setDeleteTarget,
    confirmDeleteNode,
  };

  return {
    editorViewProps,
    folderViewProps,
  };
}
