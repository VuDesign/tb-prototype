export type PreviewBlock =
  | { type: "h1"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "hr" };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMarkdownToHtml(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

export function parsePreviewBlocks(content: string, maxBlocks = 14): PreviewBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: PreviewBlock[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push({ type: "ul", items: [...listItems] });
    listItems = [];
  };

  for (const rawLine of lines) {
    if (blocks.length >= maxBlocks) break;
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      flushList();
      blocks.push({ type: "hr" });
      continue;
    }

    if (trimmed.startsWith("### ")) {
      flushList();
      blocks.push({ type: "h3", text: trimmed.slice(4).trim() });
      continue;
    }

    if (trimmed.startsWith("## ")) {
      flushList();
      blocks.push({ type: "h2", text: trimmed.slice(3).trim() });
      continue;
    }

    if (trimmed.startsWith("# ")) {
      flushList();
      blocks.push({ type: "h1", text: trimmed.slice(2).trim() });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*]\s+/, ""));
      continue;
    }

    flushList();
    blocks.push({ type: "p", text: trimmed });
  }

  flushList();
  return blocks;
}

export function markdownToHtml(content: string): string {
  const blocks = parsePreviewBlocks(content, 200);
  if (blocks.length === 0) return "";

  return blocks
    .map((block) => {
      switch (block.type) {
        case "h1":
          return `<h1>${inlineMarkdownToHtml(block.text)}</h1>`;
        case "h2":
          return `<h2>${inlineMarkdownToHtml(block.text)}</h2>`;
        case "h3":
          return `<h3>${inlineMarkdownToHtml(block.text)}</h3>`;
        case "p":
          return `<p>${inlineMarkdownToHtml(block.text)}</p>`;
        case "ul":
          return `<ul>${block.items.map((item) => `<li>${inlineMarkdownToHtml(item)}</li>`).join("")}</ul>`;
        case "hr":
          return "<hr />";
        default:
          return "";
      }
    })
    .join("");
}

export function isHtmlContent(content: string): boolean {
  return /<(?:p|h[1-6]|ul|ol|li|blockquote|strong|em|code|s|br|div|img)\b/i.test(content);
}

export function normalizeDocumentContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return "";
  if (isHtmlContent(trimmed)) return content;
  return markdownToHtml(content);
}
