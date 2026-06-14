import { selectionIsInsideLink } from "@/lib/document-links";

export type DocumentFormatAction =
  | "bold"
  | "italic"
  | "strikethrough"
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "bulletList"
  | "orderedList"
  | "blockquote"
  | "code"
  | "alignLeft"
  | "alignCenter"
  | "alignRight"
  | "link"
  | "horizontalRule"
  | "codeBlock";

function wrapInlineElement(tag: string) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  if (range.collapsed) return;

  const element = document.createElement(tag);
  try {
    range.surroundContents(element);
  } catch {
    const fragment = range.extractContents();
    element.appendChild(fragment);
    range.insertNode(element);
  }

  selection.removeAllRanges();
  const nextRange = document.createRange();
  nextRange.selectNodeContents(element);
  nextRange.collapse(false);
  selection.addRange(nextRange);
}

function formatBlock(tag: string) {
  document.execCommand("formatBlock", false, `<${tag}>`);
}

function createEmptyParagraph(): HTMLParagraphElement {
  const paragraph = document.createElement("p");
  paragraph.appendChild(document.createElement("br"));
  return paragraph;
}

function insertNodesAtRange(range: Range, nodes: Node[]): void {
  range.deleteContents();
  const fragment = document.createDocumentFragment();
  for (const node of nodes) fragment.appendChild(node);
  range.insertNode(fragment);
}

function focusNode(node: Node, atEnd = false): void {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  if (node instanceof HTMLElement && node.tagName === "CODE" && node.textContent) {
    range.selectNodeContents(node);
    range.collapse(atEnd);
  } else if (node.nodeType === Node.TEXT_NODE) {
    const length = node.textContent?.length ?? 0;
    range.setStart(node, atEnd ? length : 0);
    range.collapse(true);
  } else {
    range.selectNodeContents(node);
    range.collapse(atEnd);
  }

  selection.removeAllRanges();
  selection.addRange(range);
}

function insertHorizontalRule(): void {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  const hr = document.createElement("hr");
  const paragraph = createEmptyParagraph();
  insertNodesAtRange(range, [hr, paragraph]);
  focusNode(paragraph);
}

function insertCodeBlock(): void {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  const pre = document.createElement("pre");
  const code = document.createElement("code");

  if (!range.collapsed) {
    code.textContent = range.toString();
  }

  pre.appendChild(code);
  const paragraph = createEmptyParagraph();
  insertNodesAtRange(range, [pre, paragraph]);
  focusNode(code, Boolean(code.textContent));
}

export function applyRichTextFormat(action: DocumentFormatAction): void {
  switch (action) {
    case "bold":
      document.execCommand("bold");
      break;
    case "italic":
      document.execCommand("italic");
      break;
    case "strikethrough":
      document.execCommand("strikeThrough");
      break;
    case "code":
      wrapInlineElement("code");
      break;
    case "paragraph":
      formatBlock("p");
      break;
    case "h1":
      formatBlock("h1");
      break;
    case "h2":
      formatBlock("h2");
      break;
    case "h3":
      formatBlock("h3");
      break;
    case "bulletList":
      document.execCommand("insertUnorderedList");
      break;
    case "orderedList":
      document.execCommand("insertOrderedList");
      break;
    case "blockquote":
      formatBlock("blockquote");
      break;
    case "alignLeft":
      document.execCommand("justifyLeft");
      break;
    case "alignCenter":
      document.execCommand("justifyCenter");
      break;
    case "alignRight":
      document.execCommand("justifyRight");
      break;
    case "horizontalRule":
      insertHorizontalRule();
      break;
    case "codeBlock":
      insertCodeBlock();
      break;
    default:
      break;
  }
}

export function getActiveRichTextFormats(): Set<DocumentFormatAction> {
  const active = new Set<DocumentFormatAction>();

  try {
    if (document.queryCommandState("bold")) active.add("bold");
    if (document.queryCommandState("italic")) active.add("italic");
    if (document.queryCommandState("strikeThrough")) active.add("strikethrough");
    if (document.queryCommandState("insertUnorderedList")) active.add("bulletList");
    if (document.queryCommandState("insertOrderedList")) active.add("orderedList");
    if (document.queryCommandState("justifyCenter")) active.add("alignCenter");
    if (document.queryCommandState("justifyRight")) active.add("alignRight");
    if (document.queryCommandState("justifyLeft")) active.add("alignLeft");
  } catch {
    // queryCommandState can throw when selection is outside the editor
  }

  const block = document.queryCommandValue("formatBlock")?.toLowerCase() ?? "";
  if (block.includes("h1")) active.add("h1");
  else if (block.includes("h2")) active.add("h2");
  else if (block.includes("h3")) active.add("h3");
  else if (block.includes("blockquote")) active.add("blockquote");
  else if (block.includes("p") || block.includes("div")) active.add("paragraph");

  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    let node: Node | null = selection.getRangeAt(0).commonAncestorContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    while (node && node instanceof HTMLElement) {
      if (node.tagName === "PRE") {
        active.add("codeBlock");
        break;
      }
      if (node.tagName === "CODE") active.add("code");
      node = node.parentElement;
    }
  }

  if (selectionIsInsideLink()) active.add("link");

  return active;
}
