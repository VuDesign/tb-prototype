import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code,
  CodeXml,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  ListTree,
  Unlink,
  Pilcrow,
  List,
  ListOrdered,
  Minus,
  Redo2,
  Search,
  Strikethrough,
  TextQuote,
  Undo2,
  type LucideIcon,
} from "lucide-react";

import { DocumentInsertTablePicker } from "@/components/documents/DocumentInsertTablePicker";
import { DocumentTableToolbarMenu } from "@/components/documents/DocumentTableToolbarMenu";
import type { DocumentFormatAction } from "@/lib/document-editor-format";
import type { TableRowColumnAction } from "@/lib/document-table";
import { cn } from "@/lib/utils";

type DocumentEditorToolbarProps = {
  onFormat: (action: DocumentFormatAction) => void;
  activeFormats?: Set<DocumentFormatAction>;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onInsertLink?: () => void;
  onRemoveLink?: () => void;
  onOpenFind?: () => void;
  onToggleOutline?: () => void;
  outlineOpen?: boolean;
  onInsertTable?: (rows: number, cols: number) => void;
  tableActive?: boolean;
  onTableAction?: (action: TableRowColumnAction) => void;
  className?: string;
};

type ToolbarAction = {
  id: DocumentFormatAction;
  label: string;
  icon: LucideIcon;
};

const INLINE_ACTIONS: ToolbarAction[] = [
  { id: "bold", label: "Bold (⌘B)", icon: Bold },
  { id: "italic", label: "Italic (⌘I)", icon: Italic },
  { id: "strikethrough", label: "Strikethrough", icon: Strikethrough },
  { id: "code", label: "Inline code", icon: Code },
];

const HEADING_ACTIONS: ToolbarAction[] = [
  { id: "paragraph", label: "Paragraph", icon: Pilcrow },
  { id: "h1", label: "Heading 1", icon: Heading1 },
  { id: "h2", label: "Heading 2", icon: Heading2 },
  { id: "h3", label: "Heading 3", icon: Heading3 },
];

const LIST_ACTIONS: ToolbarAction[] = [
  { id: "bulletList", label: "Bullet list", icon: List },
  { id: "orderedList", label: "Numbered list", icon: ListOrdered },
  { id: "blockquote", label: "Quote", icon: TextQuote },
];

const ALIGN_ACTIONS: ToolbarAction[] = [
  { id: "alignLeft", label: "Align left", icon: AlignLeft },
  { id: "alignCenter", label: "Align center", icon: AlignCenter },
  { id: "alignRight", label: "Align right", icon: AlignRight },
];

const INSERT_ACTIONS: ToolbarAction[] = [
  { id: "horizontalRule", label: "Divider", icon: Minus },
  { id: "codeBlock", label: "Code block", icon: CodeXml },
];

const toolbarButtonClass =
  "flex size-8 shrink-0 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

function ToolbarDivider() {
  return <div className="mx-1 h-6 w-px shrink-0 bg-border" aria-hidden />;
}

function ToolbarIconButton({
  action,
  isActive,
  onFormat,
}: {
  action: ToolbarAction;
  isActive: boolean;
  onFormat: (action: DocumentFormatAction) => void;
}) {
  const Icon = action.icon;
  return (
    <button
      type="button"
      aria-label={action.label}
      aria-pressed={isActive}
      title={action.label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onFormat(action.id)}
      className={cn(toolbarButtonClass, isActive && "bg-muted text-foreground")}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

function getActiveFromGroup(
  actions: ToolbarAction[],
  activeFormats?: Set<DocumentFormatAction>,
  fallbackId?: DocumentFormatAction,
): DocumentFormatAction | undefined {
  const match = actions.find((action) => activeFormats?.has(action.id));
  return match?.id ?? fallbackId;
}

function ToolbarDropdown({
  items,
  defaultItemId,
  activeFormats,
  onFormat,
  menuLabel,
}: {
  items: ToolbarAction[];
  defaultItemId: DocumentFormatAction;
  activeFormats?: Set<DocumentFormatAction>;
  onFormat: (action: DocumentFormatAction) => void;
  menuLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeId = getActiveFromGroup(items, activeFormats, defaultItemId);
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];
  const TriggerIcon = activeItem.icon;
  const isGroupActive = items.some((item) => activeFormats?.has(item.id));

  const updateMenuPosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuPosition({ top: rect.bottom + 4, left: rect.left });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("resize", updateMenuPosition);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  const menu =
    open &&
    createPortal(
      <div
        ref={menuRef}
        role="menu"
        aria-label={menuLabel}
        style={{ top: menuPosition.top, left: menuPosition.left }}
        className="fixed z-[200] min-w-[10rem] rounded-md border border-border bg-white py-1 shadow-lg"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeFormats?.has(item.id) ?? false;
          return (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onFormat(item.id);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-muted",
                isActive && "bg-muted/80",
              )}
            >
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>,
      document.body,
    );

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label={menuLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        title={activeItem.label}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!open) updateMenuPosition();
          setOpen((prev) => !prev);
        }}
        className={cn(
          "flex h-8 items-center gap-0.5 rounded-[6px] pl-2 pr-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
          isGroupActive && "bg-muted text-foreground",
        )}
      >
        <TriggerIcon className="size-4 shrink-0" aria-hidden />
        <ChevronDown className="size-3 shrink-0 opacity-70" aria-hidden />
      </button>
      {menu}
    </div>
  );
}

export function DocumentEditorToolbar({
  onFormat,
  activeFormats,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onInsertLink,
  onRemoveLink,
  onOpenFind,
  onToggleOutline,
  outlineOpen = false,
  onInsertTable,
  tableActive = false,
  onTableAction,
  className,
}: DocumentEditorToolbarProps) {
  return (
    <div
      className={cn("relative z-50 shrink-0 overflow-visible border-b bg-white", className)}
    >
      <div
        className="flex h-14 items-center gap-0.5 overflow-x-auto px-4"
        role="toolbar"
        aria-label="Formatting"
      >
      {onUndo || onRedo ? (
        <>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              aria-label="Undo"
              title="Undo (⌘Z)"
              disabled={!canUndo}
              onMouseDown={(event) => event.preventDefault()}
              onClick={onUndo}
              className={cn(
                toolbarButtonClass,
                !canUndo && "pointer-events-none opacity-40",
              )}
            >
              <Undo2 className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Redo"
              title="Redo (⌘⇧Z)"
              disabled={!canRedo}
              onMouseDown={(event) => event.preventDefault()}
              onClick={onRedo}
              className={cn(
                toolbarButtonClass,
                !canRedo && "pointer-events-none opacity-40",
              )}
            >
              <Redo2 className="size-4" aria-hidden />
            </button>
          </div>
          <ToolbarDivider />
        </>
      ) : null}

      <div className="flex shrink-0 items-center gap-0.5">
        {INLINE_ACTIONS.map((action) => (
          <ToolbarIconButton
            key={action.id}
            action={action}
            isActive={activeFormats?.has(action.id) ?? false}
            onFormat={onFormat}
          />
        ))}
      </div>

      <ToolbarDivider />

      <ToolbarDropdown
        items={HEADING_ACTIONS}
        defaultItemId="paragraph"
        activeFormats={activeFormats}
        onFormat={onFormat}
        menuLabel="Heading style"
      />

      <ToolbarDivider />

      <ToolbarDropdown
        items={LIST_ACTIONS}
        defaultItemId="bulletList"
        activeFormats={activeFormats}
        onFormat={onFormat}
        menuLabel="List style"
      />

      <ToolbarDivider />

      <div className="flex shrink-0 items-center gap-0.5">
        {onInsertLink ? (
          <button
            type="button"
            aria-label="Insert link"
            title="Insert link (⌘K)"
            aria-pressed={activeFormats?.has("link") ?? false}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onInsertLink}
            className={cn(
              toolbarButtonClass,
              activeFormats?.has("link") && "bg-muted text-foreground",
            )}
          >
            <Link2 className="size-4" aria-hidden />
          </button>
        ) : null}
        {onRemoveLink ? (
          <button
            type="button"
            aria-label="Remove link"
            title="Remove link (⌘⇧K)"
            disabled={!activeFormats?.has("link")}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onRemoveLink}
            className={cn(
              toolbarButtonClass,
              !activeFormats?.has("link") && "pointer-events-none opacity-40",
            )}
          >
            <Unlink className="size-4" aria-hidden />
          </button>
        ) : null}
        {INSERT_ACTIONS.map((action) => (
          <ToolbarIconButton
            key={action.id}
            action={action}
            isActive={activeFormats?.has(action.id) ?? false}
            onFormat={onFormat}
          />
        ))}
        {onInsertTable ? <DocumentInsertTablePicker onInsert={onInsertTable} /> : null}
        {tableActive && onTableAction ? (
          <DocumentTableToolbarMenu onAction={onTableAction} />
        ) : null}
      </div>

      <ToolbarDivider />

      <ToolbarDropdown
        items={ALIGN_ACTIONS}
        defaultItemId="alignLeft"
        activeFormats={activeFormats}
        onFormat={onFormat}
        menuLabel="Text alignment"
      />

      {onOpenFind || onToggleOutline ? (
        <>
          <ToolbarDivider />
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            {onOpenFind ? (
              <button
                type="button"
                aria-label="Find in document"
                title="Find in document (⌘F)"
                onMouseDown={(event) => event.preventDefault()}
                onClick={onOpenFind}
                className={toolbarButtonClass}
              >
                <Search className="size-4" aria-hidden />
              </button>
            ) : null}
            {onToggleOutline ? (
              <button
                type="button"
                aria-label="Toggle outline"
                title="Toggle outline"
                aria-pressed={outlineOpen}
                onMouseDown={(event) => event.preventDefault()}
                onClick={onToggleOutline}
                className={cn(
                  toolbarButtonClass,
                  outlineOpen && "bg-muted text-foreground",
                )}
              >
                <ListTree className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        </>
      ) : null}
      </div>
    </div>
  );
}
