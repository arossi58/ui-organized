// @vitest-environment jsdom
/**
 * `onAreaChange` (#311): that it reaches the page, with zag's numbers, by
 * core's rules. jsdom lays nothing out and loads no picture, so both are faked:
 * the viewport measures 420 by 280 and the picture "loads" at 600 by 400, the
 * parity fixture's. When the calls come in a real browser, and that the four
 * libraries agree, is the parity gate's; the rules themselves are core's
 * `imageCropperArea.test.ts`.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ImageCropper } from "./ImageCropper.js";
import type { ImageCropperProps } from "./ImageCropper.types.js";

const rect = (width: number, height: number) =>
  ({ x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height }) as DOMRect;

const original = HTMLElement.prototype.getBoundingClientRect;
beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  if (!("ResizeObserver" in globalThis)) {
    (globalThis as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    return this.matches('[data-part="viewport"]') ? rect(420, 280) : original.call(this);
  };
});
afterAll(() => {
  HTMLElement.prototype.getBoundingClientRect = original;
});

let container: HTMLDivElement;
let root: Root;
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = (props: ImageCropperProps) =>
  act(() => {
    root.render(<ImageCropper {...props} />);
  });

function mount(props: ImageCropperProps) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  render(props);
}

/** Tasks and the renders they start. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

async function load() {
  const image = container.querySelector<HTMLImageElement>('[data-part="image"]')!;
  Object.defineProperties(image, {
    complete: { value: true },
    naturalWidth: { value: 600 },
    naturalHeight: { value: 400 },
  });
  act(() => {
    image.dispatchEvent(new Event("load"));
  });
  await settle();
}

const press = async (key: string) => {
  const selection = container.querySelector<HTMLElement>('[data-part="selection"]')!;
  act(() => {
    selection.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
  await settle();
};

const areas = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.map(([area]) => area);

describe("ImageCropper onAreaChange", () => {
  it("reports nothing before the picture loads, then its area in the picture's pixels", async () => {
    const onAreaChange = vi.fn();
    mount({ src: "/photo.png", onAreaChange });
    await settle();
    expect(onAreaChange).not.toHaveBeenCalled();
    await load();
    // The default crop, 336 by 224 at (42, 28) in the box, at 600 / 420.
    expect(areas(onAreaChange)).toEqual([{ x: 60, y: 40, width: 480, height: 320 }]);
    expect(typeof onAreaChange.mock.calls[0]![1]).toBe("function");
  });

  it("reports each key press that moves the crop, and none that does not", async () => {
    const onAreaChange = vi.fn();
    mount({ src: "/photo.png", onAreaChange });
    await load();
    await press("ArrowRight");
    await press("Shift");
    expect(areas(onAreaChange)).toEqual([
      { x: 60, y: 40, width: 480, height: 320 },
      { x: 61, y: 40, width: 480, height: 320 },
    ]);
  });

  it("reports a zoom the page set, about the crop's centre", async () => {
    const onAreaChange = vi.fn();
    mount({ src: "/photo.png", zoom: 1, onAreaChange });
    await load();
    render({ src: "/photo.png", zoom: 2, onAreaChange });
    await settle();
    expect(areas(onAreaChange)).toEqual([
      { x: 60, y: 40, width: 480, height: 320 },
      { x: 180, y: 120, width: 240, height: 160 },
    ]);
  });
});
