// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Gallery, type GalleryImage } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The carousel and the dialog are zag machines: the carousel watches its
// slides scroll into view and measures its track, and jsdom has neither.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
// The carousel scrolls its track to a page, and jsdom lays nothing out.
Element.prototype.scrollTo ??= function scrollTo() {};

const images: GalleryImage[] = [
  { src: "/one.jpg", alt: "A harbour at dawn", caption: "The harbour", width: 1600, height: 1200 },
  { id: "two", src: "/two.jpg", alt: "A lighthouse in fog", width: 1200, height: 1600 },
  { src: "/three.jpg", alt: "Boats on a slipway", caption: "The slipway" },
];

let host: HTMLElement;
// Unmounted, not just removed: the lightbox is portalled outside the host.
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

/** The lightbox's dialog, which is portalled to the page. */
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

/** Long enough for the dialog's own focus return, a frame and a task after it closes, and ours after it. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

async function press(target: Element, key: string) {
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

describe("Gallery", () => {
  it("lists its images under a heading that names the section", async () => {
    const el = await render(<Gallery title="The coast" images={images} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-gallery block-gallery--grid block-gallery--align-center block-gallery--aspect-landscape",
    );
    const title = el.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const list = el.querySelector("ul")!;
    expect(list.className).toBe(
      "block-gallery__list block-gallery__list--grid block-gallery__list--cols-3",
    );
    const items = list.querySelectorAll(":scope > li.block-gallery__item");
    expect(items).toHaveLength(3);
    const img = items[0]!.querySelector("figure.block-gallery__figure > img.block-gallery__image")!;
    expect(img.getAttribute("src")).toBe("/one.jpg");
    expect(img.getAttribute("alt")).toBe("A harbour at dawn");
    expect(img.getAttribute("width")).toBe("1600");
    expect(img.getAttribute("height")).toBe("1200");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    // A caption only where there is one.
    expect(items[0]!.querySelector("figcaption")!.textContent).toBe("The harbour");
    expect(items[0]!.querySelector("figcaption")!.className).toBe(
      "block-gallery__caption text-default-body-small",
    );
    expect(items[1]!.querySelector("figcaption")).toBeNull();
    expect(items[2]!.querySelector("img")!.hasAttribute("width")).toBe(false);
    // Without a lightbox, nothing is a button.
    expect(el.querySelector("button")).toBeNull();
  });

  it("sets a masonry in columns and keeps each image's shape", async () => {
    const el = await render(
      <Gallery
        variant="masonry"
        columns={4}
        aspectRatio="square"
        align="start"
        aria-label="Photos"
        images={images}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-gallery--masonry");
    expect(section.className).toContain("block-gallery--align-start");
    expect(section.getAttribute("aria-label")).toBe("Photos");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.querySelector("ul")!.className).toBe(
      "block-gallery__list block-gallery__list--masonry block-gallery__list--cols-4",
    );
    expect(el.querySelector(".section-header")).toBeNull();
  });

  it("shows a carousel a slide an image, named by its label", async () => {
    const el = await render(<Gallery variant="carousel" title="The coast" images={images} />);
    expect(el.querySelector("ul.block-gallery__list")).toBeNull();
    const carousel = el.querySelector(".carousel.block-gallery__carousel")!;
    expect(carousel.getAttribute("aria-label")).toBe("Gallery");
    expect(carousel.querySelectorAll("figure.block-gallery__figure")).toHaveLength(3);
  });

  it("names a carousel with label", async () => {
    const named = await render(
      <Gallery variant="carousel" label="Site photos" images={images} aria-label="Photos" />,
    );
    expect(named.querySelector(".carousel")!.getAttribute("aria-label")).toBe("Site photos");
  });

  it("takes a render element, a ref, a class and the section props", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Gallery
        ref={ref}
        render={<div />}
        className="mine"
        tone="inverse"
        padding="lg"
        width="md"
        headingLevel={3}
        eyebrow="Gallery"
        title="The coast"
        images={images}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.className).toContain("mine");
    expect(root.className).toContain("block-section--padding-lg");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.querySelector(".block-container--md")).not.toBeNull();
    expect(root.querySelector(".section-header__title")!.tagName).toBe("H3");
  });

  describe("lightbox", () => {
    it("makes each image a button named by its alt, and renders no dialog until one is pressed", async () => {
      const el = await render(<Gallery lightbox title="The coast" images={images} />);
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      expect(buttons).toHaveLength(3);
      for (const [i, button] of [...buttons].entries()) {
        expect(button.type).toBe("button");
        expect(button.getAttribute("aria-haspopup")).toBe("dialog");
        expect(button.hasAttribute("tabindex")).toBe(false);
        // The picture inside names it.
        expect(button.querySelector("img")!.getAttribute("alt")).toBe(images[i]!.alt);
        expect(button.textContent).toBe("");
      }
      // The caption stays outside the button, under it.
      expect(buttons[0]!.nextElementSibling!.tagName).toBe("FIGCAPTION");
      expect(dialog()).toBeNull();
    });

    it("opens a dialog of every image, named Image viewer", async () => {
      const el = await render(<Gallery lightbox title="The coast" images={images} />);
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      await act(async () => buttons[1]!.click());
      await settle();
      const box = dialog()!;
      expect(box).not.toBeNull();
      expect(box.getAttribute("aria-label")).toBe("Image viewer");
      expect(box.getAttribute("aria-modal")).toBe("true");
      expect(box.className).toContain("block-gallery__lightbox");
      expect(box.className).toContain("dialog__popup--lg");
      const viewer = box.querySelector(".carousel.block-gallery__viewer")!;
      // Unnamed: the dialog around it names it.
      expect(viewer.hasAttribute("aria-label")).toBe(false);
      const views = viewer.querySelectorAll("figure.block-gallery__view");
      expect(views).toHaveLength(3);
      const first = views[0]!.querySelector("img.block-gallery__view-image")!;
      expect(first.getAttribute("src")).toBe("/one.jpg");
      expect(first.getAttribute("alt")).toBe("A harbour at dawn");
      expect(first.getAttribute("loading")).toBe("lazy");
      expect(views[0]!.querySelector("figcaption")!.className).toBe(
        "block-gallery__view-caption text-default-body-medium",
      );
      expect(views[1]!.querySelector("figcaption")).toBeNull();
    });

    // Which slide the carousel shows is measured from its layout, which jsdom
    // doesn't have, so it reports the first; the arrows are followed here by
    // where focus lands on closing. The browser specs check the slides.
    it("closes onto the button of the image it moved to with the arrows", async () => {
      const el = await render(<Gallery lightbox title="The coast" images={images} />);
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      buttons[0]!.focus();
      await act(async () => buttons[0]!.click());
      await settle();
      await press(dialog()!, "ArrowRight");
      await press(dialog()!, "ArrowRight");
      // It stops at the end rather than wrapping.
      await press(dialog()!, "ArrowRight");
      await act(async () => dialog()!.querySelector<HTMLButtonElement>(".dialog__close")!.click());
      await settle();
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(buttons[2]);
    });

    it("goes to the first and last with Home and End, and closes with Escape", async () => {
      const el = await render(<Gallery lightbox aria-label="Photos" images={images} />);
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      buttons[0]!.focus();
      await act(async () => buttons[0]!.click());
      await settle();
      await press(dialog()!, "End");
      await press(dialog()!, "ArrowLeft");
      await act(async () => {
        document.activeElement!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
        );
      });
      await settle();
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(buttons[1]);
    });

    it("leaves an arrow pressed with a modifier to the browser", async () => {
      const el = await render(<Gallery lightbox aria-label="Photos" images={images} />);
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      buttons[0]!.focus();
      await act(async () => buttons[0]!.click());
      await settle();
      const event = new KeyboardEvent("keydown", {
        key: "ArrowRight",
        altKey: true,
        bubbles: true,
        cancelable: true,
      });
      await act(async () => {
        dialog()!.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(false);
      await act(async () => dialog()!.querySelector<HTMLButtonElement>(".dialog__close")!.click());
      await settle();
      expect(document.activeElement).toBe(buttons[0]);
    });

    it("turns the arrows round right to left", async () => {
      const el = await render(
        <DirectionProvider dir="rtl">
          <div dir="rtl">
            <Gallery lightbox aria-label="Photos" images={images} />
          </div>
        </DirectionProvider>,
      );
      const buttons = el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open");
      buttons[0]!.focus();
      await act(async () => buttons[0]!.click());
      await settle();
      const box = dialog()!;
      expect(box.getAttribute("dir")).toBe("rtl");
      await press(box, "ArrowLeft");
      await press(box, "ArrowLeft");
      await press(box, "ArrowRight");
      await act(async () => box.querySelector<HTMLButtonElement>(".dialog__close")!.click());
      await settle();
      expect(document.activeElement).toBe(buttons[1]);
    });

    it("names the dialog with lightboxLabel", async () => {
      const el = await render(
        <Gallery lightbox lightboxLabel="Photo viewer" aria-label="Photos" images={images} />,
      );
      await act(async () =>
        el.querySelector<HTMLButtonElement>("button.block-gallery__open")!.click(),
      );
      await settle();
      expect(dialog()!.getAttribute("aria-label")).toBe("Photo viewer");
    });

    it("keeps only the showing slide's button in a carousel's tab order", async () => {
      const el = await render(
        <Gallery lightbox variant="carousel" aria-label="Photos" images={images} />,
      );
      const buttons = [...el.querySelectorAll<HTMLButtonElement>("button.block-gallery__open")];
      expect(buttons.map((b) => b.getAttribute("tabindex"))).toEqual([null, "-1", "-1"]);
      await act(async () => buttons[0]!.click());
      await settle();
      await press(dialog()!, "ArrowRight");
      await act(async () => dialog()!.querySelector<HTMLButtonElement>(".dialog__close")!.click());
      await settle();
      // The carousel is left on the image the lightbox closed on, whose
      // button takes focus and the tab stop.
      expect(buttons.map((b) => b.getAttribute("tabindex"))).toEqual(["-1", null, "-1"]);
      expect(document.activeElement).toBe(buttons[1]);
    });
  });

  it.each([
    ["a grid with a lightbox", <Gallery key="g" lightbox title="The coast" images={images} />],
    ["a masonry", <Gallery key="m" variant="masonry" aria-label="Photos" images={images} />],
    [
      "a carousel with a lightbox",
      <Gallery key="c" variant="carousel" lightbox title="The coast" images={images} />,
    ],
  ])("hydrates %s without a mismatch", async (_, ui) => {
    host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.appendChild(host);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      const root = hydrateRoot(host, ui);
      unmount = () => root.unmount();
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
