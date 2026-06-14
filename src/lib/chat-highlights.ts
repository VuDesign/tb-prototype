export type ChatHighlightColor = "yellow" | "green" | "blue" | "pink";

export type MessageHighlight = {
  id: string;
  messageId: string;
  start: number;
  end: number;
  color: ChatHighlightColor;
};

export const CHAT_HIGHLIGHT_COLORS: {
  id: ChatHighlightColor;
  label: string;
  className: string;
}[] = [
  { id: "yellow", label: "Yellow", className: "bg-yellow-200/90 text-foreground" },
  { id: "green", label: "Green", className: "bg-emerald-200/90 text-foreground" },
  { id: "blue", label: "Blue", className: "bg-sky-200/90 text-foreground" },
  { id: "pink", label: "Pink", className: "bg-pink-200/90 text-foreground" },
];

export function highlightColorClass(color: ChatHighlightColor): string {
  return CHAT_HIGHLIGHT_COLORS.find((c) => c.id === color)?.className ?? CHAT_HIGHLIGHT_COLORS[0].className;
}
