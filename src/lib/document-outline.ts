export type DocumentOutlineItem = {
  id: string;
  level: 1 | 2 | 3;
  text: string;
};

function headingLevel(tagName: string): 1 | 2 | 3 | null {
  if (tagName === "H1") return 1;
  if (tagName === "H2") return 2;
  if (tagName === "H3") return 3;
  return null;
}

export function collectDocumentOutline(editor: HTMLElement): DocumentOutlineItem[] {
  const items: DocumentOutlineItem[] = [];

  editor.querySelectorAll("h1,h2,h3").forEach((node, index) => {
    if (!(node instanceof HTMLElement)) return;
    const level = headingLevel(node.tagName);
    if (!level) return;

    if (!node.id) {
      node.id = `doc-heading-${index}`;
    }

    items.push({
      id: node.id,
      level,
      text: node.textContent?.trim() || "Untitled section",
    });
  });

  return items;
}

export function scrollToDocumentHeading(editor: HTMLElement, headingId: string): boolean {
  const heading = editor.querySelector(`#${CSS.escape(headingId)}`);
  if (!(heading instanceof HTMLElement)) return false;
  heading.scrollIntoView({ behavior: "smooth", block: "center" });
  return true;
}
