import { describe, it, expect } from "vitest";
import {
  adjustCropAspectRatio,
  applyCropExportTransform,
  clampOffset,
  computeCropArea,
  computeDefaultCropDimensions,
  computeInitialCrop,
  computeKeyboardCrop,
  computeMoveCrop,
  computeResizeCrop,
  computeViewportResize,
  computeZoom,
  getCropOutputSize,
  getKeyboardMoveDelta,
  getMidpoint,
  getNaturalCropSize,
  getTouchDistance,
  resolveCropAspectRatio,
  resolveSizeLimits,
  roundRect,
  type CropExportParams,
  type Point,
  type Rect,
  type Size,
  type ZoomRequest,
} from "./crop-geometry.js";

/**
 * Crop rectangles captured from a **running** `@ark-ui/react` ImageCropper in
 * Chromium.
 *
 * Each row is one cropper rendered by the parity harness at a 1280×800 viewport
 * with the library's own stylesheet, read straight off the DOM: the viewport it
 * measured, and the `--crop-x`/`--crop-y`/`--crop-width`/`--crop-height` it
 * settled on.
 *
 * These are the reference values, and they are not a restatement of the
 * implementation — they are what the *other three libraries* put in the DOM, and
 * what `aria-valuenow` and `aria-valuetext` read out. The crop is a sequence of
 * clamps rather than a formula (viewport, then min/max size, then aspect ratio,
 * then the viewport again), and reordering the last two lands a few pixels away:
 * the 16:9 row below comes out at 398.222…px wide, which is not a number any
 * plausible re-derivation reaches by accident.
 *
 * To regenerate: run the parity harness, open
 * `/react.html?component=ImageCropper&props=…`, wait for
 * `[data-part="selection"][data-measured]`, and read the viewport's
 * `getBoundingClientRect()` together with the root's `--crop-x`, `--crop-y`,
 * `--crop-width` and `--crop-height`.
 */
const ZAG_CROPS: {
  name: string;
  viewport: Size;
  props: Partial<{
    aspectRatio: number;
    cropShape: "rectangle" | "circle";
    fixedCropArea: boolean;
    initialCrop: Rect;
  }>;
  crop: Rect;
}[] = [
  {
    name: "default",
    viewport: { width: 1264, height: 280 },
    props: {},
    crop: { x: 126.39999999999998, y: 28, width: 1011.2, height: 224 },
  },
  {
    name: "size/sm",
    viewport: { width: 1264, height: 200 },
    props: {},
    crop: { x: 126.39999999999998, y: 20, width: 1011.2, height: 160 },
  },
  {
    name: "size/lg",
    viewport: { width: 1264, height: 360 },
    props: {},
    crop: { x: 126.39999999999998, y: 36, width: 1011.2, height: 288 },
  },
  // A circle is a square the stylesheet rounds off — the shape resolves to a
  // 1:1 ratio in the machine and nowhere else.
  {
    name: "circle",
    viewport: { width: 1264, height: 280 },
    props: { cropShape: "circle" },
    crop: { x: 520, y: 28, width: 224, height: 224 },
  },
  // Wider than the default 80% box, so the ratio is met by losing width…
  {
    name: "16:9",
    viewport: { width: 1264, height: 280 },
    props: { aspectRatio: 16 / 9 },
    crop: {
      x: 432.8888888888889,
      y: 28.000000000000014,
      width: 398.2222222222222,
      height: 223.99999999999997,
    },
  },
  // …and narrower than it, so the ratio is met by losing height.
  {
    name: "1:1",
    viewport: { width: 1264, height: 280 },
    props: { aspectRatio: 1 },
    crop: { x: 520, y: 28, width: 224, height: 224 },
  },
  {
    name: "1:2",
    viewport: { width: 1264, height: 280 },
    props: { aspectRatio: 0.5 },
    crop: { x: 576, y: 28, width: 112, height: 224 },
  },
  {
    name: "initial crop",
    viewport: { width: 1264, height: 280 },
    props: { initialCrop: { x: 10, y: 10, width: 80, height: 80 } },
    crop: { x: 10, y: 10, width: 80, height: 80 },
  },
  // Under the machine's 40px floor on both axes.
  {
    name: "initial crop under the minimum",
    viewport: { width: 1264, height: 280 },
    props: { initialCrop: { x: 0, y: 0, width: 10, height: 10 } },
    crop: { x: 0, y: 0, width: 40, height: 40 },
  },
  // Bigger than the viewport, and placed outside it.
  {
    name: "initial crop oversized",
    viewport: { width: 1264, height: 280 },
    props: { initialCrop: { x: 5000, y: 5000, width: 5000, height: 5000 } },
    crop: { x: 0, y: 0, width: 1264, height: 280 },
  },
  // `fixedCropArea` fills the viewport rather than 80% of it — a different
  // branch of `computeDefaultCropDimensions` entirely.
  {
    name: "fixed",
    viewport: { width: 1264, height: 280 },
    props: { fixedCropArea: true },
    crop: { x: 492, y: 0, width: 280, height: 280 },
  },
  {
    name: "fixed circle",
    viewport: { width: 1264, height: 280 },
    props: { fixedCropArea: true, cropShape: "circle" },
    crop: { x: 492, y: 0, width: 280, height: 280 },
  },
  {
    name: "fixed 16:9",
    viewport: { width: 1264, height: 280 },
    props: { fixedCropArea: true, aspectRatio: 16 / 9 },
    crop: { x: 383.1111111111111, y: 0, width: 497.77777777777777, height: 280 },
  },
  {
    name: "circle at sm",
    viewport: { width: 1264, height: 200 },
    props: { cropShape: "circle" },
    crop: { x: 552, y: 20, width: 160, height: 160 },
  },
  {
    name: "16:9 at lg",
    viewport: { width: 1264, height: 360 },
    props: { aspectRatio: 16 / 9 },
    crop: { x: 376, y: 36, width: 512, height: 288 },
  },
];

/** zag's, and none of them is a prop the library exposes. */
const MIN_SIZE: Size = { width: 40, height: 40 };
const MAX_SIZE: Size = { width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY };

const VIEWPORT: Size = { width: 1264, height: 280 };

describe("computeInitialCrop", () => {
  it("reproduces the rectangles a running zag machine settled on", () => {
    for (const row of ZAG_CROPS) {
      const crop = computeInitialCrop({
        viewportRect: row.viewport,
        aspectRatio: row.props.aspectRatio,
        cropShape: row.props.cropShape ?? "rectangle",
        fixedCropArea: row.props.fixedCropArea ?? false,
        initialCrop: row.props.initialCrop,
        minSize: MIN_SIZE,
        maxSize: MAX_SIZE,
      });
      expect(crop.x, `${row.name} x`).toBeCloseTo(row.crop.x, 9);
      expect(crop.y, `${row.name} y`).toBeCloseTo(row.crop.y, 9);
      expect(crop.width, `${row.name} width`).toBeCloseTo(row.crop.width, 9);
      expect(crop.height, `${row.name} height`).toBeCloseTo(row.crop.height, 9);
    }
  });

  /**
   * The rounded rectangle is what a screen reader hears, so it is asserted as a
   * whole rather than left implied by the floats above — 432.888… has to read
   * as 433 and not as 432.
   */
  it("rounds to the values aria-valuetext reads out", () => {
    const sixteenNine = ZAG_CROPS.find((row) => row.name === "16:9")!;
    expect(roundRect(sixteenNine.crop)).toEqual({ x: 433, y: 28, width: 398, height: 224 });
  });
});

describe("computeDefaultCropDimensions", () => {
  it("fills 80% of the viewport when nothing constrains it", () => {
    expect(computeDefaultCropDimensions(VIEWPORT, undefined, false)).toEqual({
      width: 1011.2,
      height: 224,
    });
  });

  it("fills the viewport's short side when the area is fixed", () => {
    expect(computeDefaultCropDimensions(VIEWPORT, undefined, true)).toEqual({
      width: 280,
      height: 280,
    });
  });

  it("meets a wide ratio by losing height and a narrow one by losing width", () => {
    // 80% of 1264×280 is 1011.2×224, an aspect of 4.514. 16:9 is narrower than
    // that, so the height is what binds; 0.5 is narrower still.
    const wide = computeDefaultCropDimensions(VIEWPORT, 16 / 9, false);
    expect(wide.height).toBeCloseTo(224, 9);
    expect(wide.width / wide.height).toBeCloseTo(16 / 9, 9);
    // A ratio wider than the target box takes the width instead.
    const wider = computeDefaultCropDimensions(VIEWPORT, 8, false);
    expect(wider.width).toBeCloseTo(1011.2, 9);
    expect(wider.width / wider.height).toBeCloseTo(8, 9);
  });
});

describe("resolveCropAspectRatio", () => {
  it("makes a circle square and leaves a rectangle alone", () => {
    expect(resolveCropAspectRatio("circle", undefined)).toBe(1);
    expect(resolveCropAspectRatio("circle", 16 / 9)).toBe(1);
    expect(resolveCropAspectRatio("rectangle", 16 / 9)).toBe(16 / 9);
    expect(resolveCropAspectRatio("rectangle", undefined)).toBe(undefined);
  });
});

describe("resolveSizeLimits", () => {
  it("caps everything at the viewport, however large the maximum", () => {
    const limits = resolveSizeLimits({
      minSize: MIN_SIZE,
      maxSize: MAX_SIZE,
      viewportSize: VIEWPORT,
    });
    expect(limits).toEqual({
      minWidth: 40,
      minHeight: 40,
      maxWidth: 1264,
      maxHeight: 280,
      hasAspect: false,
    });
  });

  it("lets the two axes constrain each other under a ratio", () => {
    const limits = resolveSizeLimits({
      minSize: MIN_SIZE,
      maxSize: MAX_SIZE,
      viewportSize: VIEWPORT,
      aspectRatio: 16 / 9,
    });
    // The height is the binding side in a 1264×280 viewport: 280 × 16/9 = 497.8.
    expect(limits.maxHeight).toBeCloseTo(280, 9);
    expect(limits.maxWidth).toBeCloseTo(497.7777777777778, 9);
    expect(limits.minWidth / limits.minHeight).toBeCloseTo(16 / 9, 9);
  });
});

describe("computeResizeCrop", () => {
  const crop: Rect = { x: 100, y: 40, width: 200, height: 100 };
  const options = { viewportRect: VIEWPORT, minSize: MIN_SIZE, maxSize: MAX_SIZE };

  it("moves only the edges the handle owns", () => {
    expect(
      computeResizeCrop({ ...options, cropStart: crop, handlePosition: "e", delta: { x: 50, y: 0 } }),
    ).toEqual({ x: 100, y: 40, width: 250, height: 100 });
    expect(
      computeResizeCrop({ ...options, cropStart: crop, handlePosition: "w", delta: { x: -50, y: 0 } }),
    ).toEqual({ x: 50, y: 40, width: 250, height: 100 });
  });

  it("never lets a box shrink under the minimum or past the viewport", () => {
    const tiny = computeResizeCrop({
      ...options,
      cropStart: crop,
      handlePosition: "e",
      delta: { x: -1000, y: 0 },
    });
    expect(tiny.width).toBe(40);
    const huge = computeResizeCrop({
      ...options,
      cropStart: crop,
      handlePosition: "e",
      delta: { x: 5000, y: 0 },
    });
    expect(huge.x + huge.width).toBe(VIEWPORT.width);
  });

  it("keeps the ratio when one is set, whichever edge is dragged", () => {
    const resized = computeResizeCrop({
      ...options,
      cropStart: { x: 100, y: 40, width: 160, height: 90 },
      handlePosition: "se",
      delta: { x: 80, y: 0 },
      aspectRatio: 16 / 9,
    });
    expect(resized.width / resized.height).toBeCloseTo(16 / 9, 6);
  });
});

describe("computeMoveCrop", () => {
  it("keeps the size and clamps the position into the viewport", () => {
    const crop: Rect = { x: 100, y: 40, width: 200, height: 100 };
    expect(computeMoveCrop(crop, { x: 20, y: -10 }, VIEWPORT)).toEqual({
      x: 120,
      y: 30,
      width: 200,
      height: 100,
    });
    expect(computeMoveCrop(crop, { x: -500, y: -500 }, VIEWPORT)).toEqual({
      x: 0,
      y: 0,
      width: 200,
      height: 100,
    });
    expect(computeMoveCrop(crop, { x: 5000, y: 5000 }, VIEWPORT)).toEqual({
      x: 1064,
      y: 180,
      width: 200,
      height: 100,
    });
  });
});

describe("getKeyboardMoveDelta", () => {
  it("is the four arrows and nothing else", () => {
    expect(getKeyboardMoveDelta("ArrowLeft", 10)).toEqual({ x: -10, y: 0 });
    expect(getKeyboardMoveDelta("ArrowRight", 10)).toEqual({ x: 10, y: 0 });
    expect(getKeyboardMoveDelta("ArrowUp", 10)).toEqual({ x: 0, y: -10 });
    expect(getKeyboardMoveDelta("ArrowDown", 10)).toEqual({ x: 0, y: 10 });
    expect(getKeyboardMoveDelta("Enter", 10)).toEqual({ x: 0, y: 0 });
  });
});

describe("computeKeyboardCrop", () => {
  const crop: Rect = { x: 100, y: 40, width: 200, height: 100 };

  it("grows and shrinks from the nominated edge", () => {
    expect(
      computeKeyboardCrop("ArrowRight", "e", 10, crop, VIEWPORT, MIN_SIZE, MAX_SIZE).width,
    ).toBe(210);
    expect(
      computeKeyboardCrop("ArrowLeft", "e", 10, crop, VIEWPORT, MIN_SIZE, MAX_SIZE).width,
    ).toBe(190);
    expect(
      computeKeyboardCrop("ArrowDown", "s", 10, crop, VIEWPORT, MIN_SIZE, MAX_SIZE).height,
    ).toBe(110);
    expect(
      computeKeyboardCrop("ArrowUp", "s", 10, crop, VIEWPORT, MIN_SIZE, MAX_SIZE).height,
    ).toBe(90);
  });

  it("stops at the viewport edge rather than running past it", () => {
    const wide = computeKeyboardCrop(
      "ArrowRight",
      "e",
      5000,
      crop,
      VIEWPORT,
      MIN_SIZE,
      MAX_SIZE,
    );
    expect(wide.x + wide.width).toBe(VIEWPORT.width);
  });

  /**
   * #314: Alt+Left three times left Angular's square crop 3px narrower than it
   * was tall. zag 1.49 resizes by keyboard as a pointer does, so the ratio
   * holds, and the other axis gives or takes about its middle. The rectangles
   * are a running React cropper's, a square crop over a 420 by 280 picture.
   */
  it("keeps a locked ratio, as a running zag machine does", () => {
    const viewport: Size = { width: 420, height: 280 };
    let square: Rect = { x: 98, y: 28, width: 224, height: 224 };
    for (let i = 0; i < 3; i++) {
      square = computeKeyboardCrop("ArrowLeft", "e", 1, square, viewport, MIN_SIZE, MAX_SIZE, 1);
    }
    expect(square).toEqual({ x: 98, y: 29.5, width: 221, height: 221 });
    // Shift's ten, from the bottom edge: the width follows, about the centre.
    square = computeKeyboardCrop("ArrowDown", "s", 10, square, viewport, MIN_SIZE, MAX_SIZE, 1);
    expect(square).toEqual({ x: 93, y: 29.5, width: 231, height: 231 });
  });
});

/**
 * The picture's offset, zoom and the viewport resize, against a running
 * `@ark-ui/react` ImageCropper, read off the DOM as the crop rows above are
 * (`--image-zoom`, `--image-offset-x`/`-y`, `--crop-*`). The 420 by 280
 * viewport is the parity harness's 3:2 picture at `md`; the 840 by 280 one is
 * a 3:1 picture's at a 1280px window, narrowed to 560px.
 */
const PICTURE: Size = { width: 420, height: 280 };
const CENTRED: Rect = { x: 42, y: 28, width: 336, height: 224 };
const FIXED: Rect = { x: 70, y: 0, width: 280, height: 280 };

const zoomed = (
  request: ZoomRequest,
  zoom: number,
  offset: Point,
  options: { crop?: Rect; fixedCropArea?: boolean; minZoom?: number; maxZoom?: number } = {},
) =>
  computeZoom({
    request,
    zoom,
    offset,
    crop: options.crop ?? CENTRED,
    rotation: 0,
    viewportRect: PICTURE,
    fixedCropArea: options.fixedCropArea ?? false,
    minZoom: options.minZoom ?? 1,
    maxZoom: options.maxZoom ?? 5,
    zoomStep: 0.1,
    zoomSensitivity: 2,
  });

describe("clampOffset", () => {
  it("lets a zoomed picture travel until its edge meets the viewport's", () => {
    const at = (offset: Point, zoom: number) =>
      clampOffset({ zoom, rotation: 0, viewportSize: PICTURE, offset, fixedCropArea: false });
    expect(at({ x: -1000, y: -1000 }, 2)).toEqual({ x: -210, y: -140 });
    expect(at({ x: -110, y: -70 }, 2)).toEqual({ x: -110, y: -70 });
    // At zoom 1 the picture fills the viewport, so there is nowhere to go.
    expect(at({ x: 50, y: 50 }, 1)).toEqual({ x: 0, y: 0 });
    // A quarter turn swaps the axes, which no prop can ask for yet.
    expect(
      clampOffset({
        zoom: 2,
        rotation: 90,
        viewportSize: PICTURE,
        offset: { x: 1000, y: 1000 },
        fixedCropArea: false,
      }),
    ).toEqual({ x: expect.closeTo(70, 9), y: expect.closeTo(280, 9) });
  });

  it("under a fixed crop, lets the picture travel until its edge meets the crop's", () => {
    const at = (offset: Point, zoom: number) =>
      clampOffset({
        zoom,
        rotation: 0,
        viewportSize: PICTURE,
        offset,
        fixedCropArea: true,
        crop: FIXED,
      });
    // Which is what makes a fixed crop usable at zoom 1.
    expect(at({ x: -1000, y: 50 }, 1)).toEqual({ x: -70, y: 0 });
    expect(at({ x: 1000, y: 0 }, 1)).toEqual({ x: 70, y: 0 });
    expect(at({ x: 1000, y: 1000 }, 2)).toEqual({ x: 280, y: 140 });
  });
});

describe("computeZoom", () => {
  it("keeps the point under the wheel still, and clamps only on the way out", () => {
    let state = { zoom: 1, offset: { x: 0, y: 0 } };
    for (let i = 0; i < 3; i++) {
      state = zoomed(
        { trigger: "wheel", delta: -100, point: { x: 60, y: 50 } },
        state.zoom,
        state.offset,
      )!;
    }
    expect(state.zoom).toBeCloseTo(1.3, 9);
    expect(state.offset.x).toBeCloseTo(45, 9);
    expect(state.offset.y).toBeCloseTo(27, 9);
    // Out, about the far corner, which would uncover the near one: clamped.
    state = zoomed(
      { trigger: "wheel", delta: 100, point: { x: 400, y: 260 } },
      state.zoom,
      state.offset,
    )!;
    expect(state.zoom).toBeCloseTo(1.2, 9);
    expect(state.offset.x).toBeCloseTo(42, 9);
    expect(state.offset.y).toBeCloseTo(28, 9);
    // A key zooms about the crop's centre.
    state = zoomed({ trigger: "keyboard", delta: 1 }, state.zoom, state.offset)!;
    expect(state.zoom).toBeCloseTo(1.1, 9);
    expect(state.offset.x).toBeCloseTo(21, 9);
    expect(state.offset.y).toBeCloseTo(14, 9);
  });

  it("does nothing at a limit, and steps by the sign of the delta alone", () => {
    const still = { x: 0, y: 0 };
    expect(zoomed({ trigger: "wheel", delta: -1, point: still }, 5, still)).toBe(null);
    expect(zoomed({ trigger: "wheel", delta: 3, point: still }, 1, still)).toBe(null);
    expect(zoomed({ trigger: "wheel", delta: -0.01 }, 1, still)!.zoom).toBeCloseTo(1.1, 9);
    expect(zoomed({ zoom: 9 }, 2, still)!.zoom).toBe(5);
  });

  it("under a fixed crop, clamps to the crop on the way out", () => {
    let state = { zoom: 1, offset: { x: -55, y: 0 } };
    const point = { x: 90, y: 30 };
    for (let i = 0; i < 2; i++) {
      state = zoomed({ trigger: "wheel", delta: -100, point }, state.zoom, state.offset, {
        crop: FIXED,
        fixedCropArea: true,
      })!;
    }
    expect(state.zoom).toBeCloseTo(1.2, 9);
    expect(state.offset.x).toBeCloseTo(-42, 9);
    expect(state.offset.y).toBeCloseTo(22, 9);
    state = zoomed({ trigger: "wheel", delta: 100, point }, state.zoom, state.offset, {
      crop: FIXED,
      fixedCropArea: true,
    })!;
    expect(state.zoom).toBeCloseTo(1.1, 9);
    expect(state.offset.x).toBeCloseTo(-48.5, 9);
    expect(state.offset.y).toBeCloseTo(11, 9);
  });

  /**
   * Two fingers 40px apart spread to 60, then move together, then close to 20:
   * zoom by the square of the scale about their midpoint, a pan alone, and a
   * scale held at 0.5 that lands on the minimum.
   */
  it("zooms a pinch about its midpoint and pans it by the midpoint's move", () => {
    const pinch = (a: Point, b: Point) => ({
      distance: getTouchDistance(a, b),
      midpoint: getMidpoint(a, b),
    });
    const moves = [
      pinch({ x: 80, y: 100 }, { x: 120, y: 100 }),
      pinch({ x: 70, y: 100 }, { x: 130, y: 100 }),
      pinch({ x: 60, y: 90 }, { x: 120, y: 90 }),
      pinch({ x: 80, y: 90 }, { x: 100, y: 90 }),
    ];
    const seen: { zoom: number; offset: Point }[] = [];
    let state = { zoom: 1, offset: { x: 0, y: 0 } };
    for (let i = 1; i < moves.length; i++) {
      const [last, now] = [moves[i - 1]!, moves[i]!];
      const delta = last.distance - now.distance;
      state = zoomed(
        {
          trigger: "touch",
          delta,
          scale: Math.abs(delta) > 1 ? now.distance / last.distance : 1,
          point: now.midpoint,
          panDelta: { x: now.midpoint.x - last.midpoint.x, y: now.midpoint.y - last.midpoint.y },
        },
        state.zoom,
        state.offset,
      )!;
      // Plus zero, because the clamp at the minimum lands on -0, which reads 0.
      seen.push({ zoom: state.zoom, offset: { x: state.offset.x + 0, y: state.offset.y + 0 } });
    }
    expect(seen).toEqual([
      { zoom: 2.25, offset: { x: 137.5, y: 50 } },
      { zoom: 2.25, offset: { x: 127.5, y: 40 } },
      { zoom: 1, offset: { x: 0, y: 0 } },
    ]);
  });
});

describe("computeViewportResize", () => {
  const WIDE: Size = { width: 840, height: 280 };
  const NARROW: Size = { width: 544, height: 181.328125 };
  const resized = (crop: Rect, previous: Size, next: Size, aspectRatio?: number) =>
    computeViewportResize({
      crop,
      previous,
      next,
      aspectRatio,
      cropShape: "rectangle",
      minSize: MIN_SIZE,
      maxSize: MAX_SIZE,
    });
  const close = (rect: Rect) => ({
    x: expect.closeTo(rect.x, 9),
    y: expect.closeTo(rect.y, 9),
    width: expect.closeTo(rect.width, 9),
    height: expect.closeTo(rect.height, 9),
  });

  it("scales the crop with the viewport, each axis by its own factor", () => {
    const narrow = resized({ x: 168, y: 28, width: 672, height: 224 }, WIDE, NARROW);
    expect(narrow).toEqual(close({ x: 108.8, y: 18.1328125, width: 435.2, height: 145.0625 }));
    expect(resized(narrow, NARROW, WIDE)).toEqual(
      close({ x: 168, y: 28, width: 672, height: 224 }),
    );
  });

  it("re-fits a locked ratio, which the layout's rounding would otherwise bend", () => {
    const narrow = resized({ x: 616, y: 28, width: 224, height: 224 }, WIDE, NARROW, 1);
    expect(narrow).toEqual(
      close({ x: 398.93333333333334, y: 18.1328125, width: 145.0625, height: 145.0625 }),
    );
    // Back within a hundredth of a pixel of where it was: the factors agree only
    // to the layout's sixty-fourth.
    expect(resized(narrow, NARROW, WIDE, 1)).toEqual(
      close({ x: 616, y: 28, width: 223.99356617647072, height: 223.99356617647072 }),
    );
  });

  it("keeps a crop placed at the edge inside the narrowed viewport", () => {
    const narrow = resized({ x: 720, y: 20, width: 120, height: 90 }, WIDE, NARROW);
    expect(narrow).toEqual(
      close({
        x: 466.28571428571433,
        y: 12.952008928571427,
        width: 77.71428571428567,
        height: 58.284040178571416,
      }),
    );
    expect(narrow.x + narrow.width).toBeLessThanOrEqual(NARROW.width);
  });
});

describe("adjustCropAspectRatio", () => {
  it("leaves a box that already matches alone", () => {
    const square: Rect = { x: 10, y: 10, width: 100, height: 100 };
    expect(
      adjustCropAspectRatio({
        crop: square,
        viewportRect: VIEWPORT,
        aspectRatio: 1,
        cropShape: "rectangle",
        minSize: MIN_SIZE,
        maxSize: MAX_SIZE,
      }),
    ).toBe(square);
  });

  it("re-fits about the box's own centre rather than the viewport's", () => {
    const crop: Rect = { x: 100, y: 40, width: 200, height: 100 };
    const adjusted = adjustCropAspectRatio({
      crop,
      viewportRect: VIEWPORT,
      aspectRatio: 1,
      cropShape: "rectangle",
      minSize: MIN_SIZE,
      maxSize: MAX_SIZE,
    });
    expect(adjusted.width).toBeCloseTo(adjusted.height, 9);
    // The centre stays where it was: 200 across from 100 is 200, 100 down from
    // 40 is 90.
    expect(adjusted.x + adjusted.width / 2).toBeCloseTo(200, 9);
    expect(adjusted.y + adjusted.height / 2).toBeCloseTo(90, 9);
  });

  it("has nothing to do without a viewport", () => {
    const crop: Rect = { x: 0, y: 0, width: 10, height: 10 };
    expect(
      adjustCropAspectRatio({
        crop,
        viewportRect: { width: 0, height: 0 },
        aspectRatio: 1,
        cropShape: "rectangle",
        minSize: MIN_SIZE,
        maxSize: MAX_SIZE,
      }),
    ).toBe(crop);
  });
});

/**
 * #311: the area in the picture's own pixels, and the drawing of it. The
 * numbers are React's, read from zag's `getCropData()` over the parity
 * fixture: a 600 by 400 picture in its 420 by 280 box, a scale of 600 / 420.
 */
describe("the crop in the picture's own pixels", () => {
  const params = (over: Partial<CropExportParams> = {}): CropExportParams => ({
    crop: { x: 42, y: 28, width: 336, height: 224 },
    zoom: 1,
    offset: { x: 0, y: 0 },
    rotation: 0,
    flip: { horizontal: false, vertical: false },
    imageRect: { x: 0, y: 0, width: 420, height: 280 },
    naturalSize: { width: 600, height: 400 },
    ...over,
  });

  it("scales the default crop up to the picture", () => {
    expect(computeCropArea(params())).toEqual({ x: 60, y: 40, width: 480, height: 320 });
  });

  it("rounds to whole pixels, as zag does", () => {
    // One arrow press: a pixel of the box is 600 / 420 of the picture's.
    expect(computeCropArea(params({ crop: { x: 43, y: 28, width: 336, height: 224 } }))).toEqual({
      x: 61,
      y: 40,
      width: 480,
      height: 320,
    });
  });

  it("undoes the zoom about the box's centre and the pan", () => {
    // Zoom 2 about the centre: half as much picture, about its middle.
    expect(computeCropArea(params({ zoom: 2, offset: { x: 0, y: 0 } }))).toEqual({
      x: 180,
      y: 120,
      width: 240,
      height: 160,
    });
    // The picture moved 42 box pixels left under the same crop.
    expect(computeCropArea(params({ zoom: 2, offset: { x: -42, y: 0 } }))).toEqual({
      x: 210,
      y: 120,
      width: 240,
      height: 160,
    });
  });

  it("measures the output at the picture's pixels, at least one", () => {
    expect(getNaturalCropSize(params())).toEqual({ width: 480, height: 320 });
    expect(getNaturalCropSize(params({ crop: { x: 0, y: 0, width: 0.1, height: 0.1 } }))).toEqual({
      width: 1,
      height: 1,
    });
  });

  it("scales the output down into maxSize, keeping its shape, and never up", () => {
    expect(getCropOutputSize(params(), { width: 100, height: 100 })).toEqual({
      width: 100,
      height: 67,
    });
    expect(getCropOutputSize(params(), { width: 1000, height: 1000 })).toEqual({
      width: 480,
      height: 320,
    });
    expect(getCropOutputSize(params())).toEqual({ width: 480, height: 320 });
  });

  it("maps the crop's corner to the canvas's origin when it draws", () => {
    const calls: number[][] = [];
    const ctx = { setTransform: (...m: number[]) => calls.push(m) };
    const zoomed = params({ zoom: 2, offset: { x: -42, y: 0 } });
    applyCropExportTransform(ctx, zoomed, getCropOutputSize(zoomed));
    expect(calls).toHaveLength(1);
    const [a, b, c, d, e, f] = calls[0]!;
    // The picture's (210, 120) lands on the canvas's (0, 0), at one to one.
    expect(a! * 210 + c! * 120 + e!).toBeCloseTo(0);
    expect(b! * 210 + d! * 120 + f!).toBeCloseTo(0);
    expect(a).toBeCloseTo(1);
    expect(d).toBeCloseTo(1);
  });
});
