import { createPortal } from "react-dom";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DocumentImageFit, ImageResizeHandle } from "@/lib/document-image-block";
import { cn } from "@/lib/utils";

const HANDLE_POSITION: Record<
  ImageResizeHandle,
  { className: string; cursor: string; label: string }
> = {
  nw: {
    className: "-left-1.5 -top-1.5",
    cursor: "cursor-nwse-resize",
    label: "Resize top left",
  },
  ne: {
    className: "-right-1.5 -top-1.5",
    cursor: "cursor-nesw-resize",
    label: "Resize top right",
  },
  sw: {
    className: "-bottom-1.5 -left-1.5",
    cursor: "cursor-nesw-resize",
    label: "Resize bottom left",
  },
  se: {
    className: "-right-1.5 -bottom-1.5",
    cursor: "cursor-nwse-resize",
    label: "Resize bottom right",
  },
};

const FIT_LABELS: Record<DocumentImageFit, string> = {
  cover: "Cover",
  fill: "Fill",
  crop: "Crop",
};

type DocumentImageControlsProps = {
  rect: DOMRect | null;
  fit: DocumentImageFit;
  onFitChange: (fit: DocumentImageFit) => void;
  onResizePointerDown: (
    handle: ImageResizeHandle,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => void;
};

export function DocumentImageControls({
  rect,
  fit,
  onFitChange,
  onResizePointerDown,
}: DocumentImageControlsProps) {
  if (!rect) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed z-50"
      style={{
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      }}
      data-doc-image-control
    >
      <div className="absolute inset-0 rounded-md ring-2 ring-primary ring-offset-2 ring-offset-white" />

      <div
        className="absolute right-2 top-2 pointer-events-auto"
        data-doc-image-control
        onPointerDown={(event) => event.stopPropagation()}
      >
        <Select value={fit} onValueChange={(value) => onFitChange(value as DocumentImageFit)}>
          <SelectTrigger
            className="h-7 w-[5.5rem] border-white/80 bg-white/95 px-2 text-xs shadow-sm backdrop-blur-sm"
            aria-label="Image fit"
          >
            <SelectValue>{FIT_LABELS[fit]}</SelectValue>
          </SelectTrigger>
          <SelectContent data-doc-image-control>
            <SelectItem value="cover">Cover</SelectItem>
            <SelectItem value="fill">Fill</SelectItem>
            <SelectItem value="crop">Crop</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {(Object.keys(HANDLE_POSITION) as ImageResizeHandle[]).map((handle) => (
        <button
          key={handle}
          type="button"
          aria-label={HANDLE_POSITION[handle].label}
          data-doc-image-control
          className={cn(
            "absolute size-2.5 rounded-sm border-2 border-primary bg-white shadow-sm pointer-events-auto",
            HANDLE_POSITION[handle].className,
            HANDLE_POSITION[handle].cursor,
          )}
          onPointerDown={(event) => onResizePointerDown(handle, event)}
        />
      ))}
    </div>,
    document.body,
  );
}
