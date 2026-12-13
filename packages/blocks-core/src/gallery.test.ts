import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  blockGalleryListStyles,
  blockGalleryStyles,
  galleryImageKey,
  galleryKeyIndex,
  returnGalleryFocus,
  type GalleryFocusTarget,
} from "./gallery.js";

describe("blockGalleryStyles", () => {
  it("defaults to a centred grid of landscape images", () => {
    expect(blockGalleryStyles()).toBe(
      "block-gallery block-gallery--grid block-gallery--align-center block-gallery--aspect-landscape",
    );
  });

  it("names every variant, alignment and aspect ratio", () => {
    expect(blockGalleryStyles({ variant: "masonry", align: "start", aspectRatio: "square" })).toBe(
      "block-gallery block-gallery--masonry block-gallery--align-start block-gallery--aspect-square",
    );
    expect(blockGalleryStyles({ variant: "carousel", aspectRatio: "portrait" })).toBe(
      "block-gallery block-gallery--carousel block-gallery--align-center block-gallery--aspect-portrait",
    );
  });
});

describe("blockGalleryListStyles", () => {
  it("defaults to a grid of three columns", () => {
    expect(blockGalleryListStyles()).toBe(
      "block-gallery__list block-gallery__list--grid block-gallery__list--cols-3",
    );
  });

  it("names a masonry and its columns", () => {
    expect(blockGalleryListStyles({ variant: "masonry", columns: 4 })).toBe(
      "block-gallery__list block-gallery__list--masonry block-gallery__list--cols-4",
    );
    expect(blockGalleryListStyles({ columns: 2 })).toBe(
      "block-gallery__list block-gallery__list--grid block-gallery__list--cols-2",
    );
  });
});

describe("galleryImageKey", () => {
  it("is the image's id, or its src", () => {
    expect(galleryImageKey({ id: "dock", src: "/a.jpg" })).toBe("dock");
    expect(galleryImageKey({ src: "/a.jpg" })).toBe("/a.jpg");
  });
});

describe("galleryKeyIndex", () => {
  const key = (
    k: string,
    mods: { altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean } = {},
  ) => ({
    key: k,
    ...mods,
  });

  it("moves along the line with the arrows, left to right", () => {
    expect(galleryKeyIndex(key("ArrowRight"), 1, 4)).toBe(2);
    expect(galleryKeyIndex(key("ArrowLeft"), 1, 4)).toBe(0);
  });

  it("turns the arrows round right to left", () => {
    expect(galleryKeyIndex(key("ArrowLeft"), 1, 4, "rtl")).toBe(2);
    expect(galleryKeyIndex(key("ArrowRight"), 1, 4, "rtl")).toBe(0);
  });

  it("goes to the first and last with Home and End", () => {
    expect(galleryKeyIndex(key("Home"), 2, 4)).toBe(0);
    expect(galleryKeyIndex(key("End"), 1, 4)).toBe(3);
    expect(galleryKeyIndex(key("End"), 1, 4, "rtl")).toBe(3);
  });

  it("stops at either end rather than wrapping", () => {
    expect(galleryKeyIndex(key("ArrowRight"), 3, 4)).toBeNull();
    expect(galleryKeyIndex(key("ArrowLeft"), 0, 4)).toBeNull();
    expect(galleryKeyIndex(key("Home"), 0, 4)).toBeNull();
    expect(galleryKeyIndex(key("End"), 3, 4)).toBeNull();
    expect(galleryKeyIndex(key("ArrowRight"), 0, 1)).toBeNull();
  });

  it("ignores other keys, keys with a modifier, and an empty gallery", () => {
    expect(galleryKeyIndex(key("ArrowDown"), 1, 4)).toBeNull();
    expect(galleryKeyIndex(key("Enter"), 1, 4)).toBeNull();
    expect(galleryKeyIndex(key("ArrowLeft", { altKey: true }), 1, 4)).toBeNull();
    expect(galleryKeyIndex(key("ArrowRight", { metaKey: true }), 1, 4)).toBeNull();
    expect(galleryKeyIndex(key("End", { ctrlKey: true }), 1, 4)).toBeNull();
    expect(galleryKeyIndex(key("ArrowRight"), 0, 0)).toBeNull();
  });
});

describe("returnGalleryFocus", () => {
  // A document with one focused element, and buttons that take focus in it.
  function page() {
    const doc = { activeElement: null as unknown, body: {} as unknown };
    doc.activeElement = doc.body;
    const button = (): GalleryFocusTarget & { focus: ReturnType<typeof vi.fn> } => {
      const el = {
        ownerDocument: doc,
        focus: vi.fn(() => {
          doc.activeElement = el;
        }),
      };
      return el;
    };
    return { doc, button };
  }

  let frames: (() => void)[];
  beforeEach(() => {
    vi.useFakeTimers();
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => frames.push(callback));
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => {
      frames[handle - 1] = () => {};
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const nextFrame = () => frames.splice(0).forEach((frame) => frame());

  it("moves focus from the button that opened the lightbox, a frame and a task after", () => {
    const { doc, button } = page();
    const opener = button();
    const target = button();
    returnGalleryFocus(target, [opener]);
    // The dialog puts focus back on the button that opened it, a task after it closes.
    setTimeout(() => opener.focus(), 0);
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(opener);
    nextFrame();
    expect(target.focus).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(target);
  });

  it("moves focus from what had it when the lightbox opened, where a click focuses no button", () => {
    const { doc, button } = page();
    // Safari: the click left focus on the carousel around the button.
    const carousel = button();
    const target = button();
    returnGalleryFocus(target, [button(), carousel]);
    setTimeout(() => carousel.focus(), 0);
    nextFrame();
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(target);
  });

  it("moves focus that was lost to the page", () => {
    const { doc, button } = page();
    const target = button();
    returnGalleryFocus(target, [button()]);
    nextFrame();
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(target);
  });

  it("leaves focus the reader moved somewhere else", () => {
    const { doc, button } = page();
    const elsewhere = button();
    const target = button();
    returnGalleryFocus(target, [button()]);
    elsewhere.focus();
    nextFrame();
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(elsewhere);
    expect(target.focus).not.toHaveBeenCalled();
  });

  it("does nothing once cancelled", () => {
    const { doc, button } = page();
    const target = button();
    const cancel = returnGalleryFocus(target, [button()]);
    cancel();
    nextFrame();
    vi.advanceTimersByTime(0);
    expect(target.focus).not.toHaveBeenCalled();
    expect(doc.activeElement).toBe(doc.body);
  });

  it("falls back to a task alone where there are no frames", () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("requestAnimationFrame", undefined);
    const { doc, button } = page();
    const target = button();
    returnGalleryFocus(target);
    vi.advanceTimersByTime(0);
    expect(doc.activeElement).toBe(target);
  });
});
