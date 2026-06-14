import { Folder } from "lucide-react";

import {
  isHtmlContent,
  markdownToHtml,
  parsePreviewBlocks,
  type PreviewBlock,
} from "@/lib/document-markdown";
import { cn } from "@/lib/utils";

function PreviewInlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function PreviewBlocks({ blocks }: { blocks: PreviewBlock[] }) {
  if (blocks.length === 0) {
    return <p className="text-[10px] text-muted-foreground">Empty document</p>;
  }

  return (
    <div className="space-y-1.5">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h1":
            return (
              <p
                key={index}
                className="text-[11px] font-semibold leading-tight text-primary"
              >
                <PreviewInlineText text={block.text} />
              </p>
            );
          case "h2":
            return (
              <p key={index} className="text-[10px] font-semibold leading-tight text-foreground">
                <PreviewInlineText text={block.text} />
              </p>
            );
          case "h3":
            return (
              <p key={index} className="text-[10px] font-medium leading-tight text-foreground">
                <PreviewInlineText text={block.text} />
              </p>
            );
          case "p":
            return (
              <p
                key={index}
                className="text-[9px] leading-snug text-muted-foreground"
              >
                <PreviewInlineText text={block.text} />
              </p>
            );
          case "ul":
            return (
              <ul
                key={index}
                className="list-disc space-y-0.5 pl-3.5 text-[9px] leading-snug text-muted-foreground"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <PreviewInlineText text={item} />
                  </li>
                ))}
              </ul>
            );
          case "hr":
            return <div key={index} className="border-t border-border/60" />;
          default:
            return null;
        }
      })}
    </div>
  );
}

const htmlPreviewClass =
  "pointer-events-none select-none text-[9px] leading-snug text-muted-foreground [&_h1]:text-[11px] [&_h1]:font-semibold [&_h1]:text-primary [&_h2]:text-[10px] [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:text-[10px] [&_h3]:font-semibold [&_h3]:text-foreground [&_p]:mb-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-3 [&_ol]:list-decimal [&_ol]:pl-3 [&_li]:mb-0.5 [&_blockquote]:border-l [&_blockquote]:pl-2 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted/80 [&_code]:px-0.5 [&_s]:line-through";

type DocumentContentPreviewProps = {
  kind: "folder" | "document";
  content?: string;
  className?: string;
};

export function DocumentContentPreview({
  kind,
  content = "",
  className,
}: DocumentContentPreviewProps) {
  const blocks =
    kind === "document" && !isHtmlContent(content)
      ? parsePreviewBlocks(content)
      : [];
  const htmlPreview =
    kind === "document" && content.trim()
      ? isHtmlContent(content)
        ? content
        : markdownToHtml(content)
      : "";

  return (
    <div
      className={cn(
        "relative h-full min-h-0 w-full overflow-hidden bg-white",
        className,
      )}
    >
      {kind === "folder" ? (
        <div className="flex h-full items-center justify-center bg-amber-400/[0.08]">
          <Folder className="size-14 text-amber-400" strokeWidth={1.25} aria-hidden />
        </div>
      ) : (
        <div className="absolute inset-0 overflow-hidden p-3">
          {htmlPreview ? (
            <div
              className={htmlPreviewClass}
              dangerouslySetInnerHTML={{ __html: htmlPreview }}
            />
          ) : (
            <PreviewBlocks blocks={blocks} />
          )}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent"
            aria-hidden
          />
        </div>
      )}
    </div>
  );
}
