import { describe, expect, it } from "vitest";
import {
  IMAGE_CROPPER_RATIO,
  createZoomRounder,
  roundZoom,
  trackImageCropperFit,
  type ImageCropperFitRoot,
} from "./imageCropper.js";

type Listener = (event: { target: unknown }) => void;

/** A root holding a viewport holding an image, as far as the helper reads them. */
function fakeCropper(image: { complete: boolean; naturalWidth: number; naturalHeight: number }) {
  const style = new Map<string, string>();
  const viewport = {
    style: { setProperty: (name: string, value: string) => void style.set(name, value) },
  };
  const img = {
    ...image,
    matches: (selector: string) => selector.includes('data-part="image"'),
    closest: (selector: string) => (selector.includes('data-part="viewport"') ? viewport : null),
  };
  const listeners: { listener: Listener; capture: boolean }[] = [];
  const root = {
    addEventListener: (_type: string, listener: Listener, capture: boolean) =>
      void listeners.push({ listener, capture }),
    removeEventListener: (_type: string, listener: Listener) => {
      const at = listeners.findIndex((entry) => entry.listener === listener);
      if (at >= 0) listeners.splice(at, 1);
    },
    querySelector: (selector: string) => (selector.includes('data-part="image"') ? img : null),
  };
  return {
    root: root as unknown as ImageCropperFitRoot,
    img,
    listeners,
    ratio: () => style.get(IMAGE_CROPPER_RATIO),
    load: (target: unknown = img) => listeners.forEach(({ listener }) => listener({ target })),
  };
}

describe("trackImageCropperFit", () => {
  it("writes the picture's ratio onto the viewport when it loads, from a capture listener", () => {
    const cropper = fakeCropper({ complete: false, naturalWidth: 0, naturalHeight: 0 });
    trackImageCropperFit(cropper.root);
    expect(cropper.ratio()).toBeUndefined();
    // Capture, so it runs before the machine's own listener on the image.
    expect(cropper.listeners.map((entry) => entry.capture)).toEqual([true]);

    Object.assign(cropper.img, { complete: true, naturalWidth: 800, naturalHeight: 600 });
    cropper.load();
    expect(Number(cropper.ratio())).toBeCloseTo(4 / 3, 12);
  });

  it("fits at once a picture that loaded before it was called", () => {
    const cropper = fakeCropper({ complete: true, naturalWidth: 1800, naturalHeight: 600 });
    trackImageCropperFit(cropper.root);
    expect(cropper.ratio()).toBe("3");
  });

  it("follows a new picture", () => {
    const cropper = fakeCropper({ complete: true, naturalWidth: 800, naturalHeight: 600 });
    trackImageCropperFit(cropper.root);
    Object.assign(cropper.img, { naturalWidth: 600, naturalHeight: 800 });
    cropper.load();
    expect(Number(cropper.ratio())).toBeCloseTo(3 / 4, 12);
  });

  it("leaves the viewport alone for a picture that failed, and for other loads", () => {
    const cropper = fakeCropper({ complete: true, naturalWidth: 0, naturalHeight: 0 });
    trackImageCropperFit(cropper.root);
    cropper.load();
    // An unrelated element's load reaches the same capture listener.
    cropper.load({ matches: () => false, naturalWidth: 10, naturalHeight: 10 });
    expect(cropper.ratio()).toBeUndefined();
  });

  it("stops listening when cleaned up", () => {
    const cropper = fakeCropper({ complete: false, naturalWidth: 0, naturalHeight: 0 });
    trackImageCropperFit(cropper.root)();
    expect(cropper.listeners).toEqual([]);
  });
});

describe("roundZoom", () => {
  it("lands forty 0.1 steps on the whole number they add up to", () => {
    let zoom = 5;
    for (let i = 0; i < 40; i++) zoom -= 0.1;
    expect(zoom).not.toBe(1);
    expect(roundZoom(zoom)).toBe(1);

    zoom = 1;
    for (let i = 0; i < 40; i++) zoom += 0.1;
    expect(zoom).not.toBe(5);
    expect(roundZoom(zoom)).toBe(5);
  });

  it("keeps a pinch's fraction of a step", () => {
    expect(roundZoom(1.0201)).toBe(1.0201);
    expect(roundZoom(2.3456789)).toBe(2.345679);
  });
});

describe("createZoomRounder", () => {
  it("reports forty steps out from 5 as forty changes, the last exactly 1", () => {
    const next = createZoomRounder(5);
    let zoom = 5;
    const reported: number[] = [];
    // The machine's own steps, then the forty-first that only cleans up the
    // float error, clamped to 1.
    for (let i = 0; i < 41; i++) {
      zoom = Math.max(1, zoom - 0.1);
      const report = next(zoom);
      if (report !== undefined) reported.push(report);
    }
    expect(reported).toHaveLength(40);
    expect(reported.at(-1)).toBe(1);
  });

  it("stays quiet when a controlled zoom it reported comes back", () => {
    const next = createZoomRounder(1);
    expect(next(1.1)).toBe(1.1);
    // The page feeds 1.1 back; the machine takes it in place of 1.1000000000000001.
    expect(next(1.1)).toBeUndefined();
    expect(next(1.2345678)).toBe(1.234568);
    expect(next(1.234568)).toBeUndefined();
  });

  it("starts from the zoom the machine starts at", () => {
    const next = createZoomRounder(2);
    expect(next(2)).toBeUndefined();
    expect(next(1.9)).toBe(1.9);
  });
});
