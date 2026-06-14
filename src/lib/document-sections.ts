import { selectionIsInsideTable } from "@/lib/document-table";

export const DOC_SECTION_SELECTOR = "[data-doc-section]";
export const DOC_SECTION_HANDLE_SELECTOR = "[data-doc-section-handle]";
export const DOC_SECTION_CONTENT_SELECTOR = "[data-doc-section-content]";

const EDITABLE_BLOCK_TAGS = new Set([
  "P",
  "H1",
  "H2",
  "H3",
  "LI",
  "BLOCKQUOTE",
  "PRE",
]);

export function getEditableBlockElement(
  node: Node,
  editor: HTMLElement,
): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== editor) {
    if (current instanceof HTMLElement) {
      if (
        current.hasAttribute("data-doc-section") ||
        current.hasAttribute("data-doc-section-content")
      ) {
        current = current.parentNode;
        continue;
      }
      if (EDITABLE_BLOCK_TAGS.has(current.tagName)) {
        return current;
      }
    }
    current = current.parentNode;
  }
  return null;
}

const GRIP_ICON_INNER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>';

const SECTION_CLASS =
  "doc-section group/section relative grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-x-1 -ml-7 py-[8px] pl-7 rounded-md before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-md before:bg-neutral-100 before:opacity-0 before:transition-opacity before:content-[''] has-[[data-doc-section-handle]:hover]:before:opacity-100";

const HANDLE_CLASS =
  "doc-section-handle m-0 inline-flex h-[1lh] w-6 shrink-0 cursor-grab items-center justify-center self-start rounded-md border-0 bg-transparent p-0 leading-none text-muted-foreground/40 transition-colors hover:text-muted-foreground active:cursor-grabbing";

function createEmptyParagraph(): HTMLParagraphElement {
  const paragraph = document.createElement("p");
  paragraph.appendChild(document.createElement("br"));
  return paragraph;
}

export function createDocumentSection(nodes: Node[] = []): HTMLDivElement {
  const section = document.createElement("div");
  section.setAttribute("data-doc-section", "");
  section.className = SECTION_CLASS;

  const handle = document.createElement("button");
  handle.type = "button";
  handle.tabIndex = -1;
  handle.contentEditable = "false";
  handle.setAttribute("data-doc-section-handle", "");
  handle.setAttribute("aria-label", "Drag to reorder");
  handle.className = HANDLE_CLASS;
  handle.innerHTML = GRIP_ICON_INNER;

  const content = document.createElement("div");
  content.setAttribute("data-doc-section-content", "");
  content.className = "min-w-0 flex-1 outline-none";

  if (nodes.length === 0) {
    content.appendChild(createEmptyParagraph());
  } else {
    for (const node of nodes) content.appendChild(node);
  }

  section.appendChild(handle);
  section.appendChild(content);
  return section;
}

function isSkippableTextNode(node: Node): boolean {
  return node.nodeType === Node.TEXT_NODE && !(node.textContent ?? "").trim();
}

function normalizeSectionContent(content: HTMLElement): void {
  if (content.childNodes.length === 0) {
    content.appendChild(createEmptyParagraph());
    return;
  }

  const onlyBr =
    content.childNodes.length === 1 &&
    content.firstChild instanceof HTMLBRElement;
  if (onlyBr) {
    const paragraph = createEmptyParagraph();
    content.innerHTML = "";
    content.appendChild(paragraph);
  }
}

export function unwrapSectionsHtml(html: string): string {
  const root = document.createElement("div");
  root.innerHTML = html;

  root.querySelectorAll(DOC_SECTION_HANDLE_SELECTOR).forEach((node) => node.remove());

  const sections = root.querySelectorAll<HTMLElement>(DOC_SECTION_SELECTOR);
  if (sections.length === 0) return root.innerHTML;

  const out = document.createElement("div");
  for (const child of Array.from(root.childNodes)) {
    if (child instanceof HTMLElement && child.matches(DOC_SECTION_SELECTOR)) {
      const content = child.querySelector(DOC_SECTION_CONTENT_SELECTOR);
      if (content) {
        for (const node of Array.from(content.childNodes)) {
          out.appendChild(node.cloneNode(true));
        }
      }
      continue;
    }
    if (!isSkippableTextNode(child)) {
      out.appendChild(child.cloneNode(true));
    }
  }

  return out.innerHTML;
}

export function wrapHtmlInSections(html: string): string {
  const flat = unwrapSectionsHtml(html).trim();
  const root = document.createElement("div");
  root.innerHTML = flat;

  const fragment = document.createDocumentFragment();
  const children = Array.from(root.childNodes).filter((node) => !isSkippableTextNode(node));

  if (children.length === 0) {
    fragment.appendChild(createDocumentSection());
  } else {
    for (const child of children) {
      const section = createDocumentSection();
      const content = section.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
      if (!content) continue;
      content.innerHTML = "";
      content.appendChild(child.cloneNode(true));
      fragment.appendChild(section);
    }
  }

  const container = document.createElement("div");
  container.appendChild(fragment);
  return container.innerHTML;
}

export function getDocumentSectionFromNode(
  node: Node | null,
  editor: HTMLElement,
): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== editor) {
    if (current instanceof HTMLElement && current.hasAttribute("data-doc-section")) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
}

function isInsideNonSplittableBlock(node: Node, editor: HTMLElement): boolean {
  let current: Node | null = node;
  while (current && current !== editor) {
    if (!(current instanceof HTMLElement)) {
      current = current.parentNode;
      continue;
    }
    const tag = current.tagName;
    if (tag === "PRE" || tag === "CODE" && current.closest("pre")) return true;
    current = current.parentNode;
  }
  return false;
}

function focusAtStart(node: Node): void {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  if (node instanceof HTMLElement) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const firstText = walker.nextNode();
    if (firstText) {
      range.setStart(firstText, 0);
      range.collapse(true);
    } else {
      range.selectNodeContents(node);
      range.collapse(true);
    }
  } else {
    range.setStart(node, 0);
    range.collapse(true);
  }

  selection.removeAllRanges();
  selection.addRange(range);
}

function focusAtEnd(node: Node): void {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  if (node instanceof HTMLElement) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let lastText: Text | null = null;
    let current = walker.nextNode();
    while (current) {
      lastText = current as Text;
      current = walker.nextNode();
    }
    if (lastText) {
      range.setStart(lastText, lastText.length);
      range.collapse(true);
    } else {
      range.selectNodeContents(node);
      range.collapse(false);
    }
  } else {
    range.setStart(node, node.textContent?.length ?? 0);
    range.collapse(true);
  }

  selection.removeAllRanges();
  selection.addRange(range);
}

function isCaretAtEndOfBlock(range: Range, block: HTMLElement): boolean {
  const tail = range.cloneRange();
  tail.selectNodeContents(block);
  tail.setStart(range.startContainer, range.startOffset);
  return tail.toString().length === 0;
}

function ensureCollapsedSelectionInEditor(editor: HTMLElement): boolean {
  editor.focus();
  ensureEditorSections(editor);

  const selection = window.getSelection();
  if (!selection) return false;

  if (
    selection.rangeCount > 0 &&
    selection.isCollapsed &&
    selection.anchorNode &&
    editor.contains(selection.anchorNode)
  ) {
    return true;
  }

  const activeSection = getDocumentSectionFromNode(document.activeElement, editor);
  const section =
    activeSection ?? editor.querySelector<HTMLElement>(DOC_SECTION_SELECTOR);
  const content = section?.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
  const block =
    content?.querySelector<HTMLElement>("p,h1,h2,h3,h4,h5,h6,li,blockquote") ??
    content;
  if (!block) return false;

  focusAtEnd(block);
  return Boolean(
    selection.rangeCount > 0 &&
      selection.isCollapsed &&
      selection.anchorNode &&
      editor.contains(selection.anchorNode),
  );
}

function sectionContentIsEmpty(content: HTMLElement): boolean {
  const text = content.textContent?.replace(/\u00a0/g, " ").trim() ?? "";
  if (text) return false;
  return !content.querySelector(
    "hr, table, ul, ol, pre, img, blockquote, [data-doc-image-block]",
  );
}

function refreshSectionChrome(editor: HTMLElement): void {
  for (const section of editor.querySelectorAll<HTMLElement>(DOC_SECTION_SELECTOR)) {
    section.className = SECTION_CLASS;
  }
  for (const handle of editor.querySelectorAll<HTMLButtonElement>(DOC_SECTION_HANDLE_SELECTOR)) {
    handle.className = HANDLE_CLASS;
  }
}

export function ensureEditorSections(editor: HTMLElement): void {
  const hasSections = editor.querySelector(DOC_SECTION_SELECTOR);
  if (!hasSections) {
    editor.innerHTML = wrapHtmlInSections(editor.innerHTML);
    return;
  }

  refreshSectionChrome(editor);

  for (const content of editor.querySelectorAll<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR)) {
    normalizeSectionContent(content);
  }
}

/**
 * Shift+Enter inserts a line break within the current section.
 */
export function tryInsertSectionLineBreak(editor: HTMLElement): boolean {
  if (selectionIsInsideTable()) return false;
  if (!ensureCollapsedSelectionInEditor(editor)) return false;

  const selection = window.getSelection();
  if (!selection?.rangeCount) return false;

  const anchorNode = selection.anchorNode;
  if (!anchorNode || isInsideNonSplittableBlock(anchorNode, editor)) return false;

  const range = selection.getRangeAt(0);
  const block = getEditableBlockElement(anchorNode, editor);
  const atBlockEnd = block ? isCaretAtEndOfBlock(range, block) : false;

  const br = document.createElement("br");
  range.insertNode(br);

  // Browsers need a trailing <br> at end-of-block so the caret has somewhere to land.
  if (atBlockEnd) {
    const trailingBr = document.createElement("br");
    br.insertAdjacentElement("afterend", trailingBr);
    range.setStartAfter(br);
    range.setEndAfter(br);
  } else {
    range.setStartAfter(br);
    range.setEndAfter(br);
  }

  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

function splitListItemToNewSection(
  listItem: HTMLLIElement,
  range: Range,
  section: HTMLElement,
): boolean {
  const tailRange = range.cloneRange();
  tailRange.setEnd(listItem, listItem.childNodes.length);
  const tail = tailRange.extractContents();

  const hasTail = Boolean(tail.textContent?.trim());
  const newSection = createDocumentSection();
  const newContent = newSection.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
  if (!newContent) return false;

  if (hasTail) {
    const paragraph = document.createElement("p");
    paragraph.appendChild(tail);
    newContent.innerHTML = "";
    newContent.appendChild(paragraph);
  }

  section.insertAdjacentElement("afterend", newSection);

  if (!listItem.textContent?.trim()) {
    listItem.remove();
  }

  focusAtStart(newContent.firstChild ?? newContent);
  return true;
}

/**
 * Enter creates a new section below the cursor. Shift+Enter should be handled separately.
 */
export function trySplitSectionOnEnter(editor: HTMLElement): boolean {
  if (selectionIsInsideTable()) return false;

  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return false;
  if (!editor.contains(selection.anchorNode)) return false;
  if (isInsideNonSplittableBlock(selection.anchorNode!, editor)) return false;

  ensureEditorSections(editor);

  let section = getDocumentSectionFromNode(selection.anchorNode, editor);
  if (!section) return false;

  const content = section.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
  if (!content) return false;

  const range = selection.getRangeAt(0);
  let listWalker: Node | null = range.startContainer;
  if (listWalker.nodeType === Node.TEXT_NODE) listWalker = listWalker.parentElement;
  let listItem: HTMLLIElement | null = null;
  while (listWalker && listWalker !== content) {
    if (listWalker instanceof HTMLLIElement) {
      listItem = listWalker;
      break;
    }
    listWalker = listWalker.parentNode;
  }

  if (listItem && content.contains(listItem)) {
    return splitListItemToNewSection(listItem, range, section);
  }

  const tailRange = document.createRange();
  tailRange.setStart(range.startContainer, range.startOffset);
  if (content.lastChild) {
    tailRange.setEndAfter(content.lastChild);
  } else {
    tailRange.setEnd(content, 0);
  }

  const tail = tailRange.extractContents();
  const hasTail =
    Boolean(tail.textContent?.trim()) ||
    Boolean(tail.querySelector("hr, table, ul, ol, pre, img, blockquote"));

  const newSection = createDocumentSection();
  const newContent = newSection.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
  if (!newContent) return false;

  if (hasTail) {
    newContent.innerHTML = "";
    newContent.appendChild(tail);
    normalizeSectionContent(newContent);
  }

  section.insertAdjacentElement("afterend", newSection);

  if (sectionContentIsEmpty(content)) {
    content.innerHTML = "";
    content.appendChild(createEmptyParagraph());
  }

  focusAtStart(newContent.firstChild ?? newContent);
  return true;
}

export type DocumentSectionDropPosition = "before" | "after";

export function getDocumentSectionDropTarget(
  editor: HTMLElement,
  clientX: number,
  clientY: number,
  excludeSection: HTMLElement,
): { targetSection: HTMLElement; position: DocumentSectionDropPosition } | null {
  const elements = document.elementsFromPoint(clientX, clientY);

  for (const element of elements) {
    if (!(element instanceof HTMLElement)) continue;
    const section = element.closest<HTMLElement>(DOC_SECTION_SELECTOR);
    if (!section || !editor.contains(section) || section === excludeSection) continue;

    const rect = section.getBoundingClientRect();
    return {
      targetSection: section,
      position: clientY < rect.top + rect.height / 2 ? "before" : "after",
    };
  }

  return null;
}

export function moveDocumentSection(
  sourceSection: HTMLElement,
  targetSection: HTMLElement,
  position: DocumentSectionDropPosition,
): void {
  if (sourceSection === targetSection) return;

  if (position === "before") {
    targetSection.insertAdjacentElement("beforebegin", sourceSection);
    return;
  }

  targetSection.insertAdjacentElement("afterend", sourceSection);
}

export function clearDocumentSectionDropIndicators(editor: HTMLElement): void {
  editor
    .querySelectorAll<HTMLElement>("[data-doc-section-drop]")
    .forEach((section) => section.removeAttribute("data-doc-section-drop"));
}

export function setDocumentSectionDropIndicator(
  editor: HTMLElement,
  targetSection: HTMLElement,
  position: DocumentSectionDropPosition,
): void {
  clearDocumentSectionDropIndicators(editor);
  targetSection.setAttribute("data-doc-section-drop", position);
}
