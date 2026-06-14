import { getAnchorAncestor, selectionIsInsideLink } from "@/lib/document-links";
import { getEditableBlockElement } from "@/lib/document-sections";
import { applyProjectEntityLinkAppearance } from "@/lib/document-entity-link-ui";
import type { ProjectEntityLinkTarget } from "@/lib/project-entity-links";

export type EntityTypingMatch = {
  query: string;
  replaceRange: Range;
};

const MIN_WORD_QUERY_LENGTH = 2;

/** Explicit @ or [[ triggers (query may be empty right after the trigger). */
const ENTITY_TRIGGER_PATTERNS: { regex: RegExp; queryGroup: number | null }[] = [
  { regex: /@([A-Za-z0-9][A-Za-z0-9_-]*)$/, queryGroup: 1 },
  { regex: /@$/, queryGroup: null },
  { regex: /\[\[([A-Za-z0-9][A-Za-z0-9_\s-]*)$/, queryGroup: 1 },
  { regex: /\[\[$/, queryGroup: null },
];

const TYPING_WORD_RE = /([A-Za-z0-9][A-Za-z0-9_-]*)$/;

function getBlockElement(node: Node, editor: HTMLElement): HTMLElement {
  return getEditableBlockElement(node, editor) ?? editor;
}

function isInsideNonLinkableContainer(node: Node | null): boolean {
  if (!node) return false;
  const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);
  return Boolean(element?.closest("a, pre, code"));
}

function setRangeStartAtTextOffset(range: Range, root: HTMLElement, targetOffset: number): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let node = walker.nextNode();

  while (node) {
    const textNode = node as Text;
    const length = textNode.length;
    if (offset + length >= targetOffset) {
      range.setStart(textNode, targetOffset - offset);
      return;
    }
    offset += length;
    node = walker.nextNode();
  }

  range.setStart(root, 0);
}

export function getTypingEntityLinkMatch(editor: HTMLElement): EntityTypingMatch | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return null;
  if (!editor.contains(selection.anchorNode)) return null;
  if (selectionIsInsideLink() || isInsideNonLinkableContainer(selection.anchorNode)) return null;

  const cursor = selection.getRangeAt(0);
  const block = getBlockElement(cursor.startContainer, editor);
  const prefixRange = document.createRange();
  prefixRange.selectNodeContents(block);
  prefixRange.setEnd(cursor.startContainer, cursor.startOffset);

  const textBeforeCursor = prefixRange.toString();

  for (const { regex, queryGroup } of ENTITY_TRIGGER_PATTERNS) {
    const match = textBeforeCursor.match(regex);
    if (!match) continue;

    const fullMatch = match[0];
    const wordStartIndex = textBeforeCursor.length - fullMatch.length;
    const charBeforeTrigger = textBeforeCursor[wordStartIndex - 1];
    if (charBeforeTrigger && !/[\s.,;:!?()[\]{}"'—–/\\]/.test(charBeforeTrigger)) {
      continue;
    }

    const replaceRange = document.createRange();
    setRangeStartAtTextOffset(replaceRange, block, wordStartIndex);
    replaceRange.setEnd(cursor.startContainer, cursor.startOffset);

    const query =
      queryGroup === null ? "" : (match[queryGroup]?.trim() ?? "");
    return { query, replaceRange };
  }

  const wordMatch = textBeforeCursor.match(TYPING_WORD_RE);
  if (!wordMatch || wordMatch[1].length < MIN_WORD_QUERY_LENGTH) return null;

  const wordStartIndex = textBeforeCursor.length - wordMatch[1].length;
  const charBeforeWord = textBeforeCursor[wordStartIndex - 1];
  if (charBeforeWord && !/[\s.,;:!?()[\]{}"'—–/\\]/.test(charBeforeWord)) {
    return null;
  }

  const replaceRange = document.createRange();
  setRangeStartAtTextOffset(replaceRange, block, wordStartIndex);
  replaceRange.setEnd(cursor.startContainer, cursor.startOffset);

  return { query: wordMatch[1], replaceRange };
}

export function getCaretViewportPosition(): { top: number; left: number } | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;

  const range = selection.getRangeAt(0);
  if (!range.collapsed) return null;

  const rects = range.getClientRects();
  const rect = rects.length > 0 ? rects[0] : range.getBoundingClientRect();
  if (rect.height === 0 && rect.width === 0) return null;

  return { top: rect.bottom + 4, left: rect.left };
}

export function insertProjectEntityLinkAtRange(
  replaceRange: Range,
  target: ProjectEntityLinkTarget,
  linkText?: string,
): string | null {
  const selection = window.getSelection();
  if (!selection) return null;

  const trimmedText = linkText?.trim();
  replaceRange.deleteContents();

  const anchor = document.createElement("a");
  applyProjectEntityLinkAppearance(anchor, target.href, target);
  anchor.textContent = trimmedText || target.name;
  replaceRange.insertNode(anchor);

  const after = document.createRange();
  after.setStartAfter(anchor);
  after.collapse(true);
  selection.removeAllRanges();
  selection.addRange(after);

  const editor = anchor.closest("[contenteditable='true']");
  return editor instanceof HTMLElement ? editor.innerHTML : null;
}

export function cursorIsInsideProjectEntityLink(editor: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return false;
  const anchor = getAnchorAncestor(selection.getRangeAt(0).commonAncestorContainer);
  return Boolean(anchor && editor.contains(anchor));
}
