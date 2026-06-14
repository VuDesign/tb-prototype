export type DocumentImageFit = "cover" | "fill" | "crop";

export const DOC_IMAGE_BLOCK_SELECTOR = "[data-doc-image-block]";
export const DOC_IMAGE_SELECTOR = "[data-doc-image]";

const FIT_CLASS: Record<DocumentImageFit, string> = {
  cover: "doc-image-fit-cover",
  fill: "doc-image-fit-fill",
  crop: "doc-image-fit-crop",
};

const MIN_IMAGE_SIZE = 80;

export function parseImageFit(value: string | null): DocumentImageFit {
  if (value === "fill" || value === "crop") return value;
  return "cover";
}

export function getImageBlockFit(block: HTMLElement): DocumentImageFit {
  return parseImageFit(block.getAttribute("data-doc-image-fit"));
}

export function applyImageBlockFit(block: HTMLElement, fit: DocumentImageFit): void {
  block.setAttribute("data-doc-image-fit", fit);
  block.classList.remove(...Object.values(FIT_CLASS));
  block.classList.add(FIT_CLASS[fit]);

  const image = block.querySelector<HTMLImageElement>(DOC_IMAGE_SELECTOR);
  if (!image) return;

  image.style.objectFit = fit === "fill" ? "fill" : "cover";
  image.style.objectPosition = "center";

  if (fit === "crop") {
    block.style.overflow = "hidden";
    image.style.width = "100%";
    image.style.height = "100%";
  } else {
    block.style.overflow = "";
    image.style.width = "100%";
    image.style.height = "100%";
  }
}

function initializeBlockDimensions(block: HTMLElement, image: HTMLImageElement): void {
  const apply = () => {
    if (!image.naturalWidth || !image.naturalHeight) return;
    if (block.style.width && block.style.height) return;

    const parent = block.parentElement;
    const maxWidth = parent?.clientWidth || 560;
    const width = Math.min(image.naturalWidth, maxWidth);
    const height = (width / image.naturalWidth) * image.naturalHeight;

    block.style.width = `${Math.round(width)}px`;
    block.style.height = `${Math.round(height)}px`;
  };

  if (image.complete) apply();
  else image.addEventListener("load", apply, { once: true });
}

export function createImageBlockElement(
  src: string,
  alt: string,
  fit: DocumentImageFit = "cover",
): HTMLDivElement {
  const block = document.createElement("div");
  block.setAttribute("data-doc-image-block", "");
  block.contentEditable = "false";
  block.className =
    "doc-image-block relative inline-block max-w-full rounded-md align-top";
  applyImageBlockFit(block, fit);

  const image = document.createElement("img");
  image.src = src;
  image.alt = alt;
  image.draggable = false;
  image.setAttribute("data-doc-image", "");
  image.className = "doc-editor-image block h-full w-full rounded-md select-none";

  block.appendChild(image);
  initializeBlockDimensions(block, image);
  return block;
}

export function wrapOrphanImagesInBlocks(root: HTMLElement): void {
  root.querySelectorAll<HTMLImageElement>(DOC_IMAGE_SELECTOR).forEach((image) => {
    if (image.closest(DOC_IMAGE_BLOCK_SELECTOR)) return;

    const block = createImageBlockElement(
      image.src,
      image.alt || "Image",
      parseImageFit(image.getAttribute("data-doc-image-fit")),
    );

    const width = image.style.width || image.getAttribute("width");
    const height = image.style.height || image.getAttribute("height");
    if (width) block.style.width = width.endsWith("px") || width.endsWith("%") ? width : `${width}px`;
    if (height) block.style.height = height.endsWith("px") || height.endsWith("%") ? height : `${height}px`;

    image.replaceWith(block);
  });
}

export function getImageBlockFromNode(node: Node | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const block = node.closest<HTMLElement>(DOC_IMAGE_BLOCK_SELECTOR);
  return block;
}

export function getBlockDimensions(block: HTMLElement): { width: number; height: number } {
  const rect = block.getBoundingClientRect();
  return {
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
}

export function setBlockDimensions(
  block: HTMLElement,
  width: number,
  height: number,
): void {
  block.style.width = `${Math.max(MIN_IMAGE_SIZE, Math.round(width))}px`;
  block.style.height = `${Math.max(MIN_IMAGE_SIZE, Math.round(height))}px`;
}

export type ImageResizeHandle = "nw" | "ne" | "sw" | "se";

export function resizeImageBlockFromHandle(
  block: HTMLElement,
  handle: ImageResizeHandle,
  deltaX: number,
  deltaY: number,
  origin: { width: number; height: number },
  lockAspectRatio: boolean,
): void {
  let width = origin.width;
  let height = origin.height;
  const aspect = origin.width / origin.height;

  if (handle === "se") {
    width = origin.width + deltaX;
    height = lockAspectRatio ? width / aspect : origin.height + deltaY;
  } else if (handle === "sw") {
    width = origin.width - deltaX;
    height = lockAspectRatio ? width / aspect : origin.height + deltaY;
  } else if (handle === "ne") {
    width = origin.width + deltaX;
    height = lockAspectRatio ? width / aspect : origin.height - deltaY;
  } else if (handle === "nw") {
    width = origin.width - deltaX;
    height = lockAspectRatio ? width / aspect : origin.height - deltaY;
  }

  width = Math.max(MIN_IMAGE_SIZE, width);
  height = Math.max(MIN_IMAGE_SIZE, height);

  if (lockAspectRatio) {
    height = width / aspect;
  }

  setBlockDimensions(block, width, height);
}
