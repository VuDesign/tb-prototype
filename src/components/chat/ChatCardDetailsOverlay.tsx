import { type ReactNode } from "react";

import type { ChatCardMetadata } from "@/lib/chat-metadata";
import { cn } from "@/lib/utils";

export type ChatDetailsTab = "summary" | "details";

type ChatCardDetailsOverlayProps = {
  metadata: ChatCardMetadata;
  activeTab: ChatDetailsTab;
  onActiveTabChange: (tab: ChatDetailsTab) => void;
  onClose: () => void;
};

function MetadataRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground/80">
        {label}
      </dt>
      <dd className="mt-0.5 text-xs leading-snug text-foreground">{children}</dd>
    </div>
  );
}

export function ChatCardDetailsOverlay({
  metadata,
  activeTab,
  onActiveTabChange,
  onClose,
}: ChatCardDetailsOverlayProps) {
  return (
    <div
      data-canvas-chrome
      className="absolute inset-x-0 bottom-0 top-14 z-20"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label="Close chat details"
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      />

      <div className="absolute inset-x-0 top-0 z-10 flex h-[80%] min-h-0 flex-col bg-white shadow-[0_4px_6px_-2px_rgba(0,0,0,0.08)]">
        <div role="tablist" aria-label="Chat information" className="flex shrink-0 gap-1 border-b px-3">
          {(
            [
              { id: "summary" as const, label: "Summary" },
              { id: "details" as const, label: "Details" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={cn(
                "relative -mb-px px-2 py-2 text-xs font-medium transition-colors",
                activeTab === tab.id
                  ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
              onClick={(e) => {
                e.stopPropagation();
                onActiveTabChange(tab.id);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5" role="tabpanel">
          {activeTab === "summary" ? (
            <div className="min-w-0">
              {metadata.summary ? (
                <>
                  <p className="text-xs leading-relaxed text-foreground">{metadata.summary}</p>
                  {metadata.summaryKind === "preview" ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">Preview from conversation</p>
                  ) : null}
                </>
              ) : (
                <p className="text-xs italic leading-relaxed text-muted-foreground">
                  No summary yet. Send messages in this chat to see a preview here.
                </p>
              )}
            </div>
          ) : (
            <dl className="grid gap-5 sm:grid-cols-2">
              <MetadataRow label="Created by">{metadata.createdByName}</MetadataRow>
              <MetadataRow label="Created">{metadata.createdAtLabel}</MetadataRow>
              <MetadataRow label="Contributors">{metadata.contributors.join(", ")}</MetadataRow>
              <MetadataRow label="Last updated">{metadata.updatedAtLabel}</MetadataRow>
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
