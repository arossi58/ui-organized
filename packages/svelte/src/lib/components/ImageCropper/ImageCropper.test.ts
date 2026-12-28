import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { flushSync } from "svelte";
import { render } from "@testing-library/svelte";
import ImageCropper from "./ImageCropper.svelte";

/**
 * jsdom ships no `ResizeObserver`, and the machine watches the viewport with one
 * the moment it mounts — without this every case below dies in an effect rather
 * than on its assertion. The stub observes nothing on purpose: a jsdom element
 * has no box to report, which is exactly why the crop rect is untestable here.
 */
beforeAll(() => {
  if ("ResizeObserver" in globalThis) return;
  (globalThis as Record<string, unknown>).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

/**
 * The half of ImageCropper the parity gate cannot see.
 *
 * Every geometry the machine computes — the crop rect, the image transform, each
 * handle's placement — is written as an inline style, and `style` is not part of
 * the contract. So the gate proves the parts and their state attributes match
 * across the four libraries and says nothing about whether `zoom` reached the
 * machine at all.
 *
 * What is *not* covered anywhere yet: the crop rect. It is measured from the
 * loaded image and the viewport's box, both of which are zero in jsdom, so
 * `initialCrop`, `aspectRatio` and the zoom bounds have no observable effect
 * until a real layout exists. Moving and resizing the box is pointer work.
 * Both belong to the Playwright harness, which does not cover this component
 * yet.
 */
describe("ImageCropper", () => {
  const styleOf = (container: HTMLElement) =>
    container.querySelector('[data-part="root"]')!.getAttribute("style") ?? "";

  it("passes the zoom through to the machine", () => {
    const { container } = render(ImageCropper, { props: { src: "/a.png", zoom: 2 } });
    // Whitespace-tolerant: the SSR renderer writes `--image-zoom:2` and the
    // client one re-serialises it as `--image-zoom: 2`.
    expect(styleOf(container)).toMatch(/--image-zoom:\s*2\b/);
  });

  it("passes the uncontrolled zoom through to the machine", () => {
    const { container } = render(ImageCropper, { props: { src: "/a.png", defaultZoom: 3 } });
    expect(styleOf(container)).toMatch(/--image-zoom:\s*3\b/);
  });

  it("puts the crop shape on the root and the selection", () => {
    const { container } = render(ImageCropper, { props: { src: "/a.png", cropShape: "circle" } });
    expect(container.querySelector('[data-part="root"]')!.getAttribute("data-shape")).toBe("circle");
    expect(container.querySelector('[data-part="selection"]')!.getAttribute("data-shape")).toBe(
      "circle",
    );
  });

  it("disables the selection, the viewport and every handle when the crop is fixed", () => {
    const { container } = render(ImageCropper, { props: { src: "/a.png", fixedCropArea: true } });
    expect(container.querySelector('[data-part="root"]')!.hasAttribute("data-fixed")).toBe(true);
    expect(container.querySelector('[data-part="viewport"]')!.hasAttribute("data-disabled")).toBe(
      true,
    );
    const handles = [...container.querySelectorAll('[data-part="handle"]')];
    expect(handles).toHaveLength(8);
    expect(handles.every((h) => h.hasAttribute("data-disabled"))).toBe(true);
  });

  it("renders the image the caller asked for", () => {
    const { container } = render(ImageCropper, {
      props: { src: "/photo.png", alt: "A photograph" },
    });
    const image = container.querySelector('[data-part="image"]')!;
    expect(image.getAttribute("src")).toBe("/photo.png");
    expect(image.getAttribute("alt")).toBe("A photograph");
  });
});

/**
 * `onAreaChange` (#311): that it reaches the page, with zag's numbers, by core's
 * rules. jsdom lays nothing out and loads no picture, so both are faked: the
 * viewport measures 420 by 280 and the picture "loads" at 600 by 400, the
 * parity fixture's. When the calls come in a real browser, and that the four
 * libraries agree, is the parity gate's; the rules themselves are core's
 * `imageCropperArea.test.ts`.
 */
describe("ImageCropper onAreaChange", () => {
  const original = HTMLElement.prototype.getBoundingClientRect;
  beforeAll(() => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (!this.matches('[data-part="viewport"]')) return original.call(this);
      const box = { x: 0, y: 0, left: 0, top: 0, right: 420, bottom: 280 };
      return { ...box, width: 420, height: 280 } as DOMRect;
    };
  });
  afterAll(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    flushSync();
  };

  async function load(container: HTMLElement) {
    const image = container.querySelector<HTMLImageElement>('[data-part="image"]')!;
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: 600 },
      naturalHeight: { value: 400 },
    });
    image.dispatchEvent(new Event("load"));
    await settle();
  }

  async function press(container: HTMLElement, key: string) {
    container
      .querySelector('[data-part="selection"]')!
      .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    await settle();
  }

  const areas = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.map(([area]) => area);

  it("reports nothing before the picture loads, then its area in the picture's pixels", async () => {
    const onAreaChange = vi.fn();
    const { container } = render(ImageCropper, { props: { src: "/photo.png", onAreaChange } });
    await settle();
    expect(onAreaChange).not.toHaveBeenCalled();
    await load(container);
    // The default crop, 336 by 224 at (42, 28) in the box, at 600 / 420.
    expect(areas(onAreaChange)).toEqual([{ x: 60, y: 40, width: 480, height: 320 }]);
    expect(typeof onAreaChange.mock.calls[0]![1]).toBe("function");
  });

  it("reports each key press that moves the crop, and none that does not", async () => {
    const onAreaChange = vi.fn();
    const { container } = render(ImageCropper, { props: { src: "/photo.png", onAreaChange } });
    await load(container);
    await press(container, "ArrowRight");
    await press(container, "Shift");
    expect(areas(onAreaChange)).toEqual([
      { x: 60, y: 40, width: 480, height: 320 },
      { x: 61, y: 40, width: 480, height: 320 },
    ]);
  });

  it("reports a zoom the page set, about the crop's centre", async () => {
    const onAreaChange = vi.fn();
    const { container, rerender } = render(ImageCropper, {
      props: { src: "/photo.png", zoom: 1, onAreaChange },
    });
    await load(container);
    await rerender({ src: "/photo.png", zoom: 2, onAreaChange });
    await settle();
    expect(areas(onAreaChange)).toEqual([
      { x: 60, y: 40, width: 480, height: 320 },
      { x: 180, y: 120, width: 240, height: 160 },
    ]);
  });
});
