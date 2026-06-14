import { createImageBlockElement } from "@/lib/document-image-block";
import {
  createDocumentSection,
  DOC_SECTION_CONTENT_SELECTOR,
  DOC_SECTION_SELECTOR,
  ensureEditorSections,
  getDocumentSectionFromNode,
} from "@/lib/document-sections";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
]);

const IMAGE_EXTENSION_RE = /\.(jpe?g|png|gif|webp|svg)$/i;

export function isAcceptedImageFile(file: File): boolean {
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) return false;
  const mime = file.type.toLowerCase();
  if (mime && ACCEPTED_IMAGE_TYPES.has(mime)) return true;
  if (mime.startsWith("image/")) return true;
  return IMAGE_EXTENSION_RE.test(file.name);
}

export function getImageFilesFromDataTransfer(dataTransfer: DataTransfer | null): File[] {
  if (!dataTransfer) return [];

  const files: File[] = [];

  for (const file of Array.from(dataTransfer.files)) {
    if (isAcceptedImageFile(file)) files.push(file);
  }
  if (files.length > 0) return files;

  for (const item of Array.from(dataTransfer.items)) {
    if (item.kind !== "file") continue;
    const file = item.getAsFile();
    if (file && isAcceptedImageFile(file)) files.push(file);
  }

  return files;
}

function getImageUrlFromDataTransfer(dataTransfer: DataTransfer): string | null {
  const uriList = dataTransfer.getData("text/uri-list");
  const uri = uriList
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("#"));
  if (uri && (uri.startsWith("data:image/") || IMAGE_EXTENSION_RE.test(uri))) {
    return uri;
  }

  const html = dataTransfer.getData("text/html");
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  const src = match?.[1];
  if (src && (src.startsWith("data:image/") || IMAGE_EXTENSION_RE.test(src))) {
    return src;
  }

  return null;
}

export function clipboardHasImages(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  if (getImageFilesFromDataTransfer(dataTransfer).length > 0) return true;
  return Array.from(dataTransfer.items).some((item) => item.type.startsWith("image/"));
}

export function dataTransferHasImages(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  if (getImageFilesFromDataTransfer(dataTransfer).length > 0) return true;

  const types = Array.from(dataTransfer.types).map((type) => type.toLowerCase());
  return (
    types.includes("files") ||
    types.includes("application/x-moz-file") ||
    types.includes("public.file-url") ||
    types.includes("public.png") ||
    types.includes("public.jpeg") ||
    types.includes("public.tiff")
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function getRangeFromPoint(
  editor: HTMLElement,
  clientX: number,
  clientY: number,
): Range | null {
  const doc = editor.ownerDocument;

  if (typeof doc.caretRangeFromPoint === "function") {
    const range = doc.caretRangeFromPoint(clientX, clientY);
    if (range && editor.contains(range.startContainer)) return range;
  }

  if (typeof doc.caretPositionFromPoint === "function") {
    const position = doc.caretPositionFromPoint(clientX, clientY);
    if (position && editor.contains(position.offsetNode)) {
      const range = doc.createRange();
      range.setStart(position.offsetNode, position.offset);
      range.collapse(true);
      return range;
    }
  }

  return null;
}

function getCollapsedSelectionRange(editor: HTMLElement): Range | null {
  const selection = editor.ownerDocument.defaultView?.getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.startContainer)) return null;
  return range;
}

function focusSectionContent(section: HTMLElement): void {
  const selection = section.ownerDocument.defaultView?.getSelection();
  const content = section.querySelector(DOC_SECTION_CONTENT_SELECTOR);
  if (!selection || !content) return;

  const range = section.ownerDocument.createRange();
  range.selectNodeContents(content);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function createImageSection(src: string, alt: string): HTMLDivElement {
  const section = createDocumentSection();
  const content = section.querySelector<HTMLElement>(DOC_SECTION_CONTENT_SELECTOR);
  if (!content) return section;
  content.innerHTML = "";
  content.appendChild(createImageBlockElement(src, alt));
  return section;
}

export function insertDocumentImageSections(
  editor: HTMLElement,
  range: Range | null,
  images: { src: string; alt: string }[],
): void {
  if (images.length === 0) return;

  ensureEditorSections(editor);

  let anchor =
    (range ? getDocumentSectionFromNode(range.startContainer, editor) : null) ??
    editor.querySelector<HTMLElement>(`${DOC_SECTION_SELECTOR}:last-child`);

  for (const image of images) {
    const section = createImageSection(image.src, image.alt);
    if (anchor) {
      anchor.insertAdjacentElement("afterend", section);
    } else {
      editor.appendChild(section);
    }
    anchor = section;
  }

  if (!anchor) return;

  const trailing = createDocumentSection();
  anchor.insertAdjacentElement("afterend", trailing);
  focusSectionContent(trailing);
}

function resolveInsertRange(
  editor: HTMLElement,
  dropPoint?: { clientX: number; clientY: number } | null,
): Range | null {
  if (dropPoint != null) {
    return getRangeFromPoint(editor, dropPoint.clientX, dropPoint.clientY);
  }
  return getCollapsedSelectionRange(editor);
}

export async function insertDocumentImagesFromFiles(
  editor: HTMLElement,
  files: File[],
  dropPoint?: { clientX: number; clientY: number } | null,
): Promise<number> {
  const accepted = files.filter(isAcceptedImageFile);
  if (accepted.length === 0) return 0;

  const range = resolveInsertRange(editor, dropPoint);

  const images = await Promise.all(
    accepted.map(async (file) => ({
      src: await readFileAsDataUrl(file),
      alt: file.name.replace(/\.[^.]+$/, "") || "Image",
    })),
  );

  insertDocumentImageSections(editor, range, images);
  return images.length;
}

export async function insertDocumentImagesFromDrop(
  editor: HTMLElement,
  dataTransfer: DataTransfer,
  dropPoint?: { clientX: number; clientY: number } | null,
): Promise<number> {
  const files = getImageFilesFromDataTransfer(dataTransfer);
  if (files.length > 0) {
    return insertDocumentImagesFromFiles(editor, files, dropPoint);
  }

  const url = getImageUrlFromDataTransfer(dataTransfer);
  if (!url) return 0;

  insertDocumentImageSections(editor, resolveInsertRange(editor, dropPoint), [
    { src: url, alt: "Image" },
  ]);
  return 1;
}
