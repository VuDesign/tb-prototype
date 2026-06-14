import { applyRichTextFormat } from "@/lib/document-editor-format";
import { getEditableBlockElement } from "@/lib/document-sections";
import { selectionIsInsideTable } from "@/lib/document-table";

type BlockShortcut = {
  prefix: string;
  action: "h1" | "h2" | "h3" | "bulletList" | "orderedList" | "blockquote";
};

const BLOCK_SHORTCUTS: BlockShortcut[] = [
  { prefix: "# ", action: "h1" },
  { prefix: "## ", action: "h2" },
  { prefix: "### ", action: "h3" },
  { prefix: "- ", action: "bulletList" },
  { prefix: "* ", action: "bulletList" },
  { prefix: "1. ", action: "orderedList" },
  { prefix: "> ", action: "blockquote" },
];

function getBlockElement(node: Node, editor: HTMLElement): HTMLElement | null {
  return getEditableBlockElement(node, editor);
}

function getTextBeforeCursor(editor: HTMLElement): string {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return "";
  if (!editor.contains(selection.anchorNode)) return "";

  const cursor = selection.getRangeAt(0);
  const block = getBlockElement(cursor.startContainer, editor);
  if (!block) return "";

  const prefixRange = document.createRange();
  prefixRange.selectNodeContents(block);
  prefixRange.setEnd(cursor.startContainer, cursor.startOffset);
  return prefixRange.toString();
}

function deletePrefixFromBlock(block: HTMLElement, prefixLength: number): void {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let remaining = prefixLength;
  const textNodes: Text[] = [];

  let node = walker.nextNode();
  while (node) {
    textNodes.push(node as Text);
    node = walker.nextNode();
  }

  for (const textNode of textNodes) {
    const length = textNode.length;
    if (remaining >= length) {
      remaining -= length;
      textNode.textContent = "";
    } else if (remaining > 0) {
      textNode.textContent = textNode.textContent?.slice(remaining) ?? "";
      remaining = 0;
      break;
    } else {
      break;
    }
  }

  block.normalize();
}

/**
 * On Space at end of a markdown-style prefix, convert the current block.
 * Pass the incoming character (e.g. `" "`) because keydown fires before it is inserted.
 * Returns true when the shortcut was applied.
 */
export function tryApplyMarkdownBlockShortcut(
  editor: HTMLElement,
  incomingChar = "",
): boolean {
  if (selectionIsInsideTable()) return false;

  const textBefore = getTextBeforeCursor(editor);
  const shortcut = BLOCK_SHORTCUTS.find(
    (item) => textBefore + incomingChar === item.prefix,
  );
  if (!shortcut) return false;

  const selection = window.getSelection();
  if (!selection?.rangeCount) return false;
  const block = getBlockElement(selection.getRangeAt(0).startContainer, editor);
  if (!block) return false;

  deletePrefixFromBlock(block, shortcut.prefix.length);
  applyRichTextFormat(shortcut.action);

  return true;
}

/**
 * On Enter in an empty block that is only `---`, insert a horizontal rule.
 */
export function tryApplyMarkdownHorizontalRule(editor: HTMLElement): boolean {
  if (selectionIsInsideTable()) return false;

  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return false;
  if (!editor.contains(selection.anchorNode)) return false;

  const block = getBlockElement(selection.getRangeAt(0).startContainer, editor);
  if (!block) return false;

  const text = block.textContent?.trim() ?? "";
  if (text !== "---") return false;

  block.textContent = "";
  applyRichTextFormat("horizontalRule");
  return true;
}
