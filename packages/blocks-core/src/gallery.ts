/**
 * Gallery: its class recipes, and the logic every adapter's lightbox shares.
 *
 * Nothing here touches a framework. `returnGalleryFocus` touches the DOM, and
 * through the few members it names rather than the DOM's types, which this
 * package is built without.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockGalleryColumns,
  BlockGalleryImageData,
  BlockGalleryVariant,
} from "./showcase.js";

/**
 * The shape a `grid` or `carousel` Gallery crops each image to: 1:1
 * (`square`), 4:3 (`landscape`) or 3:4 (`portrait`). A `masonry` Gallery shows
 * each image at its own shape.
 */
export type BlockGalleryAspectRatio = "square" | "landscape" | "portrait";

/**
 * A Gallery's root, on top of the section classes: how it lays out its images,
 * whether the heading centres or starts at the edge, and the shape a `grid` or
 * `carousel` crops each image to.
 */
export const blockGalleryStyles = cva("block-gallery", {
  variants: {
    variant: {
      grid: "block-gallery--grid",
      masonry: "block-gallery--masonry",
      carousel: "block-gallery--carousel",
    } satisfies Record<BlockGalleryVariant, string>,
    align: {
      center: "block-gallery--align-center",
      start: "block-gallery--align-start",
    },
    aspectRatio: {
      square: "block-gallery--aspect-square",
      landscape: "block-gallery--aspect-landscape",
      portrait: "block-gallery--aspect-portrait",
    } satisfies Record<BlockGalleryAspectRatio, string>,
  },
  defaultVariants: { variant: "grid", align: "center", aspectRatio: "landscape" },
});

export type BlockGalleryVariants = VariantProps<typeof blockGalleryStyles>;

/**
 * The list a `grid` or `masonry` Gallery sets its images in: equal cells, or
 * CSS columns, and the columns it has at its widest. Two at first, three from
 * md, and four from lg when it has them.
 */
export const blockGalleryListStyles = cva("block-gallery__list", {
  variants: {
    variant: {
      grid: "block-gallery__list--grid",
      masonry: "block-gallery__list--masonry",
    } satisfies Record<Exclude<BlockGalleryVariant, "carousel">, string>,
    columns: {
      2: "block-gallery__list--cols-2",
      3: "block-gallery__list--cols-3",
      4: "block-gallery__list--cols-4",
    } satisfies Record<BlockGalleryColumns, string>,
  },
  defaultVariants: { variant: "grid", columns: 3 },
});

export type BlockGalleryListVariants = VariantProps<typeof blockGalleryListStyles>;

/** An image's key, and its slide's id in a carousel: its `id`, or its `src`. */
export function galleryImageKey(image: Pick<BlockGalleryImageData, "id" | "src">): string {
  return image.id ?? image.src;
}

/** The part of a keyboard event `galleryKeyIndex` reads. A `KeyboardEvent` is one. */
export interface GalleryKey {
  readonly key: string;
  readonly altKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
}

/**
 * The image a key moves a lightbox to, from `index` of `count`: the next one
 * for the arrow that points along the line (ArrowRight, or ArrowLeft right to
 * left), the previous one for the other, and the first or last for Home and
 * End. `null` for any other key, for a key pressed with Alt, Control or Meta
 * (Alt+ArrowLeft is the browser's Back), or for an arrow pressed at an end:
 * the lightbox stops there rather than wrapping, as the library Carousel does.
 */
export function galleryKeyIndex(
  event: GalleryKey,
  index: number,
  count: number,
  dir: "ltr" | "rtl" = "ltr",
): number | null {
  const { key } = event;
  const last = count - 1;
  if (last < 0 || event.altKey || event.ctrlKey || event.metaKey) return null;
  const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  let next: number;
  if (key === forward) next = index + 1;
  else if (key === back) next = index - 1;
  else if (key === "Home") next = 0;
  else if (key === "End") next = last;
  else return null;
  next = Math.min(Math.max(next, 0), last);
  return next === index ? null : next;
}

/** The part of an element `returnGalleryFocus` touches. An `HTMLElement` is one. */
export interface GalleryFocusTarget {
  focus(): void;
  readonly ownerDocument: { readonly activeElement: unknown; readonly body: unknown };
}

type Timers = {
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
  setTimeout: (callback: () => void, ms?: number) => unknown;
  clearTimeout: (handle: never) => void;
};

/**
 * Hand focus to the button of the image a lightbox closed on, once the dialog
 * has put it back where it was.
 *
 * Each library's Dialog returns focus to whatever had it when the dialog
 * opened: the button of the image first clicked, or, in Safari, which never
 * focuses a clicked button, the page or the carousel around it. Its focus trap
 * does that a task after the dialog closes (zag's `setTimeout`), or a frame
 * after (zag without a trap, and the CDK's), so this waits a frame and then a
 * task, and moves focus on only if it is on one of `from`, or nowhere: a
 * reader who closed the lightbox by moving focus somewhere else keeps it there.
 *
 * Pass as `from` the button first clicked and the element that had focus when
 * the lightbox opened. Returns a cleanup that cancels a move still waiting.
 */
export function returnGalleryFocus(
  target: GalleryFocusTarget,
  from: readonly unknown[] = [],
): () => void {
  const timers = globalThis as unknown as Timers;
  let frame: number | undefined;
  let task: unknown;
  const move = () => {
    task = undefined;
    const { activeElement, body } = target.ownerDocument;
    if (activeElement === target) return;
    if (activeElement == null || activeElement === body || from.includes(activeElement)) {
      target.focus();
    }
  };
  const later = () => {
    frame = undefined;
    task = timers.setTimeout(move, 0);
  };
  if (timers.requestAnimationFrame) frame = timers.requestAnimationFrame(later);
  else later();
  return () => {
    if (frame !== undefined) timers.cancelAnimationFrame?.(frame);
    if (task !== undefined) timers.clearTimeout(task as never);
  };
}
