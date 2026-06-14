import { unwrapSectionsHtml } from "@/lib/document-sections";

const FIND_MARK_SELECTOR = "mark[data-doc-find]";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function clearFindHighlights(root: HTMLElement): void {
  root.querySelectorAll(FIND_MARK_SELECTOR).forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
  });
  root.normalize();
}

function shouldSkipTextNode(node: Text): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest(FIND_MARK_SELECTOR)) return true;
  if (parent.closest("pre")) return true;
  return false;
}

type TextMatch = {
  node: Text;
  start: number;
  end: number;
};

function collectTextMatches(root: HTMLElement, query: string): TextMatch[] {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [];

  const regex = new RegExp(escapeRegex(normalizedQuery), "gi");
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const matches: TextMatch[] = [];

  let current = walker.nextNode();
  while (current) {
    if (current instanceof Text && !shouldSkipTextNode(current)) {
      const text = current.data;
      regex.lastIndex = 0;
      let match = regex.exec(text);
      while (match) {
        matches.push({
          node: current,
          start: match.index,
          end: match.index + match[0].length,
        });
        match = regex.exec(text);
      }
    }
    current = walker.nextNode();
  }

  return matches;
}

function wrapTextMatch(match: TextMatch): HTMLElement {
  const range = document.createRange();
  range.setStart(match.node, match.start);
  range.setEnd(match.node, match.end);

  const mark = document.createElement("mark");
  mark.dataset.docFind = "match";
  range.surroundContents(mark);
  return mark;
}

export function applyFindHighlights(
  root: HTMLElement,
  query: string,
  activeIndex = 0,
): { matchCount: number; activeIndex: number } {
  clearFindHighlights(root);

  const matches = collectTextMatches(root, query);
  if (matches.length === 0) {
    return { matchCount: 0, activeIndex: 0 };
  }

  // Wrap from end to start so text node offsets stay valid.
  const sorted = [...matches].sort((a, b) => {
    const rangeA = document.createRange();
    rangeA.setStart(a.node, a.start);
    const rangeB = document.createRange();
    rangeB.setStart(b.node, b.start);
    return rangeB.compareBoundaryPoints(Range.START_TO_START, rangeA);
  });

  const marks: HTMLElement[] = [];
  for (const match of sorted) {
    try {
      marks.push(wrapTextMatch(match));
    } catch {
      // Range can fail across partial element boundaries — skip that match.
    }
  }

  const orderedMarks = Array.from(root.querySelectorAll<HTMLElement>(FIND_MARK_SELECTOR));
  const matchCount = orderedMarks.length;
  const safeIndex = Math.min(Math.max(activeIndex, 0), Math.max(matchCount - 1, 0));

  orderedMarks.forEach((mark, index) => {
    mark.dataset.docFind = index === safeIndex ? "active" : "match";
  });

  orderedMarks[safeIndex]?.scrollIntoView({ behavior: "smooth", block: "center" });

  return { matchCount, activeIndex: safeIndex };
}

export function getFindMatchCount(root: HTMLElement): number {
  return root.querySelectorAll(FIND_MARK_SELECTOR).length;
}

export function sanitizeEditorHtmlForSave(html: string): string {
  const root = document.createElement("div");
  root.innerHTML = html;
  clearFindHighlights(root);
  return unwrapSectionsHtml(root.innerHTML);
}
