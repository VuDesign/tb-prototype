import { Bot } from "lucide-react";

import { cn } from "@/lib/utils";

type ChatMessageAvatarProps = {
  role: "user" | "assistant";
  displayName?: string;
  className?: string;
};

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function ChatMessageAvatar({ role, displayName, className }: ChatMessageAvatarProps) {
  const isUser = role === "user";
  const label = isUser ? (displayName?.trim() || "User") : "Assistant";

  return (
    <span
      role="img"
      aria-label={`${label} avatar`}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-medium",
        isUser
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {isUser ? (
        initialsFromName(displayName ?? "User")
      ) : (
        <Bot className="size-3.5" strokeWidth={2} aria-hidden />
      )}
    </span>
  );
}
