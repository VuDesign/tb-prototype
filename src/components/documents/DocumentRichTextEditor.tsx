import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { ensureEntityLinksInEditor } from "@/lib/document-entity-link-ui";
import { wrapOrphanImagesInBlocks } from "@/lib/document-image-block";
import { ensureDocumentTables } from "@/lib/document-table";
import { clipboardHasImages, insertDocumentImagesFromDrop } from "@/lib/document-images";
import {
  ensureEditorSections,
  unwrapSectionsHtml,
  wrapHtmlInSections,
} from "@/lib/document-sections";
import { parseProjectEntityLink, type ProjectEntityLinkTarget } from "@/lib/project-entity-links";
import { cn } from "@/lib/utils";

type DocumentRichTextEditorProps = {
  documentId: string;
  html: string;
  editorRef: React.RefObject<HTMLDivElement | null>;
  onChange: (html: string) => void;
  onSelectionChange?: () => void;
  onProjectEntityLinkClick?: (link: {
    projectId: string;
    spaceId: string;
    nodeId?: string;
    href: string;
  }) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onInput?: () => void;
  onTableContextMenu?: (event: MouseEvent<HTMLDivElement>) => void;
  onEditorPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  onImagesInserted?: () => void;
  entityLinkTargets?: ProjectEntityLinkTarget[];
  className?: string;
};

const editorProseClass =
  "min-h-full outline-none text-[14px] font-normal leading-[1.5] [&_a]:cursor-pointer [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-primary/80 [&_[data-doc-section]]:mb-1 [&_[data-doc-section]]:grid [&_[data-doc-section]]:grid-cols-[1.5rem_minmax(0,1fr)] [&_[data-doc-section]]:items-start [&_[data-doc-section]]:gap-x-1 [&_[data-doc-section][data-doc-section-dragging]]:opacity-50 [&_[data-doc-section][data-doc-section-drop=before]]:border-t-2 [&_[data-doc-section][data-doc-section-drop=before]]:border-primary/60 [&_[data-doc-section][data-doc-section-drop=after]]:border-b-2 [&_[data-doc-section][data-doc-section-drop=after]]:border-primary/60 [&_[data-doc-section-handle]]:m-0 [&_[data-doc-section-handle]]:border-0 [&_[data-doc-section-handle]]:bg-transparent [&_[data-doc-section-handle]]:p-0 [&_[data-doc-section-handle]]:leading-none [&_[data-doc-section-handle]]:h-[1lh] [&_[data-doc-section-handle]]:self-start [&_[data-doc-section-handle]]:opacity-0 [&_[data-doc-section]:has(>_[data-doc-section-content]>h1)_[data-doc-section-handle]]:h-[1.875rem] [&_[data-doc-section]:has(>_[data-doc-section-content]>h2)_[data-doc-section-handle]]:h-[1.5625rem] [&_[data-doc-section]:has(>_[data-doc-section-content]>h3)_[data-doc-section-handle]]:h-[1.40625rem] [&_[data-doc-section]:hover_[data-doc-section-handle]]:opacity-100 [&_[data-doc-section]:focus-within_[data-doc-section-handle]]:opacity-100 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:leading-tight [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:leading-tight [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:leading-tight [&_p]:mb-0 [&_p]:text-[14px] [&_p]:font-normal [&_p]:leading-[1.5] [&_ul]:mb-0 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-0 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-0.5 [&_li]:text-[14px] [&_li]:font-normal [&_li]:leading-[1.5] [&_blockquote]:mb-0 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_hr]:my-2 [&_hr]:border-border [&_pre]:mb-0 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border/60 [&_pre]:bg-muted/50 [&_pre]:p-3 [&_pre_code]:block [&_pre_code]:whitespace-pre-wrap [&_pre_code]:rounded-none [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:font-mono [&_pre_code]:text-[0.9em] [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.9em] [&_table]:mb-0 [&_table]:w-full [&_table]:table-fixed [&_table]:border-collapse [&_table]:border [&_table]:border-border [&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-sm [&_th]:font-semibold [&_th]:text-foreground [&_th_p]:mb-0 [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:text-sm [&_td_p]:mb-0 [&_mark[data-doc-find=match]]:rounded-sm [&_mark[data-doc-find=match]]:bg-yellow-200/80 [&_mark[data-doc-find=active]]:rounded-sm [&_mark[data-doc-find=active]]:bg-amber-300/90 [&_mark[data-doc-find=active]]:ring-1 [&_mark[data-doc-find=active]]:ring-amber-500/50 [&_.doc-image-block]:my-0 [&_.doc-image-block]:max-w-full [&_img.doc-editor-image]:rounded-md [&_s]:line-through [&:has(>[data-doc-section]:only-child>[data-doc-section-content]>p:only-child:empty)]:before:pointer-events-none [&:has(>[data-doc-section]:only-child>[data-doc-section-content]>p:only-child:empty)]:before:text-muted-foreground [&:has(>[data-doc-section]:only-child>[data-doc-section-content]>p:only-child:empty)]:before:content-[attr(data-placeholder)]";

export function DocumentRichTextEditor({
  documentId,
  html,
  editorRef,
  onChange,
  onSelectionChange,
  onProjectEntityLinkClick,
  onKeyDown,
  onInput,
  onTableContextMenu,
  onEditorPointerDown,
  onImagesInserted,
  entityLinkTargets = [],
  className,
}: DocumentRichTextEditorProps) {
  const loadedDocumentIdRef = useRef<string | null>(null);
  const lastAppliedHtmlRef = useRef<string>("");

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const documentChanged = loadedDocumentIdRef.current !== documentId;
    const htmlChanged = html !== lastAppliedHtmlRef.current;
    const isEditing = document.activeElement === editor;

    const sectionHtml = wrapHtmlInSections(html);

    if (documentChanged) {
      editor.innerHTML = sectionHtml;
      wrapOrphanImagesInBlocks(editor);
      ensureDocumentTables(editor);
      ensureEditorSections(editor);
      ensureEntityLinksInEditor(editor, entityLinkTargets);
      loadedDocumentIdRef.current = documentId;
      lastAppliedHtmlRef.current = html;
      return;
    }

    if (htmlChanged && !isEditing) {
      editor.innerHTML = sectionHtml;
      wrapOrphanImagesInBlocks(editor);
      ensureDocumentTables(editor);
      ensureEditorSections(editor);
      ensureEntityLinksInEditor(editor, entityLinkTargets);
      lastAppliedHtmlRef.current = html;
    }
  }, [documentId, editorRef, entityLinkTargets, html]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || entityLinkTargets.length === 0) return;
    ensureEntityLinksInEditor(editor, entityLinkTargets);
  }, [editorRef, entityLinkTargets]);

  const syncContent = () => {
    const editor = editorRef.current;
    if (!editor) return;
    wrapOrphanImagesInBlocks(editor);
    ensureDocumentTables(editor);
    ensureEditorSections(editor);
    ensureEntityLinksInEditor(editor, entityLinkTargets);
    const nextHtml = unwrapSectionsHtml(editor.innerHTML);
    lastAppliedHtmlRef.current = nextHtml;
    onChange(nextHtml);
    onSelectionChange?.();
    onInput?.();
  };

  const commitImagesInserted = () => {
    syncContent();
    onImagesInserted?.();
  };

  const handlePaste = async (event: ClipboardEvent<HTMLDivElement>) => {
    const editor = editorRef.current;
    if (!editor) return;

    if (event.clipboardData && clipboardHasImages(event.clipboardData)) {
      event.preventDefault();
      const inserted = await insertDocumentImagesFromDrop(editor, event.clipboardData);
      if (inserted > 0) commitImagesInserted();
      return;
    }

    const text = event.clipboardData.getData("text/plain");
    if (!text) return;
    event.preventDefault();
    document.execCommand("insertText", false, text);
    syncContent();
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest("a");
    if (!anchor) return;

    const href = anchor.getAttribute("href");
    if (!href) return;

    const parsed = parseProjectEntityLink(href);
    if (!parsed) return;

    event.preventDefault();
    onProjectEntityLinkClick?.({
      projectId: parsed.projectId,
      spaceId: parsed.spaceId,
      nodeId: parsed.type === "document" ? parsed.nodeId : undefined,
      href,
    });
  };

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline
      data-placeholder="Start writing…"
      className={cn(editorProseClass, className)}
      onInput={syncContent}
      onPaste={handlePaste}
      onBlur={syncContent}
      onKeyDown={onKeyDown}
      onKeyUp={onSelectionChange}
      onMouseUp={onSelectionChange}
      onClick={handleClick}
      onContextMenu={onTableContextMenu}
      onPointerDown={onEditorPointerDown}
    />
  );
}
