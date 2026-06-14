import { useRef } from "react";
import { Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";

type CanvasImportScreenProps = {
  onClose: () => void;
};

export function CanvasImportScreen({ onClose }: CanvasImportScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      data-canvas-chrome
      className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-xl border bg-background p-6 shadow-lg">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2"
          aria-label="Close upload"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>

        <div className="space-y-1 pr-8">
          <h2 className="text-base font-semibold tracking-tight">Upload files</h2>
          <p className="text-sm text-muted-foreground">
            Add documents, images, or other files to this space. Imports will appear on the canvas
            once processing is available in the prototype.
          </p>
        </div>

        <button
          type="button"
          className="mt-6 flex w-full flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors hover:border-border hover:bg-muted/40"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="size-8 text-muted-foreground" />
          <span className="text-sm font-medium">Choose files or drag them here</span>
          <span className="text-xs text-muted-foreground">PDF, Markdown, images, and more</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={() => {
            // Prototype: selection acknowledged; persistence not wired yet.
          }}
        />

        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={() => fileInputRef.current?.click()}>
            Browse files
          </Button>
        </div>
      </div>
    </div>
  );
}
