const MIN_SUMMARY_SOURCE_LENGTH = 48;
const SUMMARY_MAX_LENGTH = 520;

function extractPlainTextFromHtml(html: string): string {
  const root = document.createElement("div");
  root.innerHTML = html;
  return (root.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function trimToWordBoundary(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace < maxLength * 0.6) return `${slice.trim()}…`;
  return `${slice.slice(0, lastSpace).trim()}…`;
}

/** Build a short auto-generated summary from document HTML content. */
export function generateDocumentSummary(content: string): string | undefined {
  const plain = extractPlainTextFromHtml(content);
  if (plain.length < MIN_SUMMARY_SOURCE_LENGTH) return undefined;

  const sentences = plain.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [plain];
  const joined = sentences.slice(0, 3).join(" ").trim();
  const candidate = joined || plain;
  return trimToWordBoundary(candidate, SUMMARY_MAX_LENGTH);
}

export function summaryLikelyTruncated(summary: string): boolean {
  return summary.length > 180 || summary.includes("\n");
}
