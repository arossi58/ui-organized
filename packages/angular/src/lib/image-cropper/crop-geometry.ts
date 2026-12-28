/**
 * The crop box's arithmetic, ported from `@zag-js/image-cropper` 1.49.2.
 *
 * ── Why it is a port rather than an invention ───────────────────────────────
 *
 * Everything a caller can see about an ImageCropper is a *number*: the crop
 * rectangle reaches the DOM as `--crop-x`/`--crop-y`/`--crop-width`/
 * `--crop-height`, and it reaches assistive technology as `aria-valuenow`,
 * `aria-valuemax` and an `aria-valuetext` that reads the rectangle out loud.
 * The parity gate compares those aria attributes, so "a sensible crop box" is
 * not good enough — Angular has to arrive at the *same* rectangle React does,
 * to the pixel, from the same viewport.
 *
 * There is no way to get there by re-deriving it. The rules are not a formula
 * but a sequence of clamps applied in a particular order, and the order is
 * load-bearing: a crop is fitted to the viewport, then to the min/max size,
 * then to the aspect ratio, then re-clamped into the viewport, and doing the
 * last two the other way round produces a box that is a few pixels different
 * and reads differently. So this is a transcription, function for function,
 * with zag's names kept so the two can be diffed when it is next upgraded.
 *
 * It is checked rather than trusted: `crop-geometry.spec.ts` holds crop
 * rectangles captured from a **running** `@ark-ui/react` ImageCropper in
 * Chromium — the viewport it measured and the rectangle it settled on — and
 * asserts this file reproduces them.
 *
 * ── The picture's offset ────────────────────────────────────────────────────
 *
 * The picture moves under the crop too: panned by a drag, the arrow keys under a
 * fixed crop, or a pinch's midpoint, and moved by every zoom, which keeps the
 * point it zooms about still. `clampOffset`, `computeZoom` and
 * `computeViewportResize` are zag's rules for that, and the parity gate holds
 * them to React's numbers as it holds the crop.
 *
 * And the way back: `computeCropArea` maps the crop to the picture's own
 * pixels, as zag's `getCropData()` does, and `applyCropExportTransform` sets a
 * canvas up to draw that part of the picture, as its `getCroppedImage()` does.
 *
 * ── What is deliberately left out ───────────────────────────────────────────
 *
 * Rotation and flipping. The library's public `ImageCropper` exposes neither
 * (no `rotation`, `flip` or `onRotationChange` prop in any of the four
 * packages), so the machine's values are fixed at `0` and `false`. The offset
 * rules still take a rotation, as zag's do, so they read the same; Angular
 * always passes `0`.
 */

export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point, Size {}

/** How much of the viewport a crop fills when nothing else decides. zag's. */
export const DEFAULT_VIEWPORT_FILL = 0.8;

/** Two aspect ratios closer than this are the same one. zag's tolerance. */
const ASPECT_RATIO_TOLERANCE = 1e-3;

const { min, max, abs, round, hypot, PI, cos, sin } = Math;

const clamp = (value: number, low: number, high: number) => min(max(value, low), high);

export const ZERO_POINT: Point = { x: 0, y: 0 };

export const addPoints = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });

export const subtractPoints = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });

export const isSameSize = (a: Size, b: Size) => a.width === b.width && a.height === b.height;

export const isVisibleRect = (rect: Size) => rect.width > 0 && rect.height > 0;

export const roundRect = (rect: Rect): Rect => ({
  x: round(rect.x),
  y: round(rect.y),
  width: round(rect.width),
  height: round(rect.height),
});

export const clampPoint = (point: Point, low: Point, high: Point): Point => ({
  x: clamp(point.x, low.x, high.x),
  y: clamp(point.y, low.y, high.y),
});

export const getCenterPoint = (rect: Rect): Point => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

/** How far a crop of this size may be moved before it leaves the viewport. */
export const getMaxBounds = (crop: Size, viewport: Size): Point => ({
  x: max(0, viewport.width - crop.width),
  y: max(0, viewport.height - crop.height),
});

export const centerRect = (size: Size, viewport: Size): Point => ({
  x: max(0, (viewport.width - size.width) / 2),
  y: max(0, (viewport.height - size.height) / 2),
});

export const getViewportCenter = (size: Size): Point => ({
  x: size.width / 2,
  y: size.height / 2,
});

export const scaleRect = (rect: Rect, scale: Point): Rect => ({
  x: rect.x * scale.x,
  y: rect.y * scale.y,
  width: rect.width * scale.x,
  height: rect.height * scale.y,
});

const scaleSize = (size: Size, scale: number): Size => ({
  width: size.width * scale,
  height: size.height * scale,
});

/** How far apart two fingers are. */
export const getTouchDistance = (p1: Point, p2: Point) => hypot(p1.x - p2.x, p1.y - p2.y);

/** Halfway between two fingers, less `offset`: the viewport's corner, in zag's use. */
export const getMidpoint = (p1: Point, p2: Point, offset: Point = ZERO_POINT): Point => ({
  x: (p1.x + p2.x) / 2 - offset.x,
  y: (p1.y + p2.y) / 2 - offset.y,
});

export const centerCropOnPoint = (crop: Size, center: Point, viewport: Size): Point =>
  clampPoint(
    { x: center.x - crop.width / 2, y: center.y - crop.height / 2 },
    { x: 0, y: 0 },
    getMaxBounds(crop, viewport),
  );

/** A circular crop is a square one that the stylesheet rounds off. */
export const resolveCropAspectRatio = (
  shape: "rectangle" | "circle",
  aspectRatio: number | undefined,
): number | undefined => (shape === "circle" ? 1 : aspectRatio);

const isLeftHandle = (v: HandlePosition) => v === "w" || v === "nw" || v === "sw";
const isRightHandle = (v: HandlePosition) => v === "e" || v === "ne" || v === "se";
const isTopHandle = (v: HandlePosition) => v === "n" || v === "nw" || v === "ne";
const isBottomHandle = (v: HandlePosition) => v === "s" || v === "sw" || v === "se";
const isCornerHandle = (v: HandlePosition) =>
  (isLeftHandle(v) || isRightHandle(v)) && (isTopHandle(v) || isBottomHandle(v));
const isHorizontalEdgeHandle = (v: HandlePosition) =>
  (isLeftHandle(v) || isRightHandle(v)) && !(isTopHandle(v) || isBottomHandle(v));
const isVerticalEdgeHandle = (v: HandlePosition) =>
  (isTopHandle(v) || isBottomHandle(v)) && !(isLeftHandle(v) || isRightHandle(v));

export type HandlePosition = "n" | "e" | "s" | "w" | "ne" | "se" | "sw" | "nw";

/** Every corner and edge, in the order zag names them. */
export const CROP_HANDLES: readonly HandlePosition[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
];

const hasAspectRatio = (value: number | undefined): value is number =>
  typeof value === "number" && value > 0;

interface SizeLimits {
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
  hasAspect: boolean;
}

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * The size a crop is allowed to be, in this viewport, at this aspect ratio.
 *
 * The viewport is a hard ceiling on both axes — a crop bigger than what it is
 * cropping is meaningless — and with an aspect ratio the two axes constrain each
 * other, so the pass below runs twice: once to fit the width and once to check
 * the height that implies.
 */
export function resolveSizeLimits(options: {
  minSize: Size;
  maxSize: Size;
  viewportSize: Size;
  aspectRatio?: number;
}): SizeLimits {
  const { minSize, maxSize, viewportSize, aspectRatio } = options;
  let minWidth = min(minSize.width, viewportSize.width);
  let minHeight = min(minSize.height, viewportSize.height);

  let maxWidth = maxSize?.width ?? viewportSize.width;
  if (!Number.isFinite(maxWidth)) maxWidth = viewportSize.width;
  maxWidth = min(maxWidth, viewportSize.width);
  let maxHeight = maxSize?.height ?? viewportSize.height;
  if (!Number.isFinite(maxHeight)) maxHeight = viewportSize.height;
  maxHeight = min(maxHeight, viewportSize.height);
  maxWidth = max(minWidth, maxWidth);
  maxHeight = max(minHeight, maxHeight);

  const hasAspect = hasAspectRatio(aspectRatio);
  if (hasAspect) {
    const minWidthWithAspect = max(minWidth, minHeight * aspectRatio);
    const minHeightWithAspect = minWidthWithAspect / aspectRatio;
    minWidth = min(minWidthWithAspect, viewportSize.width);
    minHeight = min(minHeightWithAspect, viewportSize.height);
    let constrainedMaxWidth = min(maxWidth, maxHeight * aspectRatio, viewportSize.width);
    let constrainedMaxHeight = constrainedMaxWidth / aspectRatio;
    if (constrainedMaxHeight > maxHeight || constrainedMaxHeight > viewportSize.height) {
      constrainedMaxHeight = min(maxHeight, viewportSize.height);
      constrainedMaxWidth = constrainedMaxHeight * aspectRatio;
    }
    maxWidth = max(minWidth, min(constrainedMaxWidth, viewportSize.width));
    maxHeight = max(minHeight, min(constrainedMaxHeight, viewportSize.height));
  } else {
    maxWidth = max(minWidth, min(maxWidth, viewportSize.width));
    maxHeight = max(minHeight, min(maxHeight, viewportSize.height));
  }
  return { minWidth, minHeight, maxWidth, maxHeight, hasAspect };
}

/**
 * Fit a width and a height to the aspect ratio and the limits, both ways round,
 * and keep whichever moved less.
 *
 * The two-way trial is zag's, and it is what stops a crop from collapsing: fixing
 * the width can drive the height under its minimum, fixing the height can drive
 * the width over the viewport, and only one of the two will be legal at the
 * extremes.
 */
function clampAspectSize(params: {
  widthValue: number;
  heightValue: number;
  limits: SizeLimits;
  viewportRect: Size;
  aspectRatio: number;
}): Size {
  const { widthValue, heightValue, limits, viewportRect, aspectRatio } = params;
  const { minWidth, minHeight, maxWidth, maxHeight } = limits;

  const constrainWidthFromHeight = (height: number): Size => {
    let width = clamp(height * aspectRatio, minWidth, maxWidth);
    width = min(width, viewportRect.width);
    return { width, height: width / aspectRatio };
  };

  const clampByWidth = (value: number): Size => {
    let width = clamp(value, minWidth, maxWidth);
    width = min(width, viewportRect.width);
    let height = width / aspectRatio;
    if (height < minHeight) ({ width, height } = constrainWidthFromHeight(minHeight));
    if (height > maxHeight) {
      ({ width, height } = constrainWidthFromHeight(min(maxHeight, viewportRect.height)));
    }
    if (height > viewportRect.height) {
      ({ width, height } = constrainWidthFromHeight(viewportRect.height));
      if (height < minHeight) ({ width, height } = constrainWidthFromHeight(minHeight));
    }
    return { width, height };
  };

  const clampByHeight = (value: number): Size => {
    let height = clamp(value, minHeight, maxHeight);
    height = min(height, viewportRect.height);
    let width = height * aspectRatio;
    width = clamp(width, minWidth, maxWidth);
    width = min(width, viewportRect.width);
    let adjustedHeight = width / aspectRatio;
    if (adjustedHeight < minHeight) {
      ({ width, height: adjustedHeight } = constrainWidthFromHeight(minHeight));
    }
    if (adjustedHeight > maxHeight) {
      ({ width, height: adjustedHeight } = constrainWidthFromHeight(
        min(maxHeight, viewportRect.height),
      ));
    }
    if (width > viewportRect.width) {
      width = viewportRect.width;
      adjustedHeight = width / aspectRatio;
      if (adjustedHeight > maxHeight) {
        ({ width, height: adjustedHeight } = constrainWidthFromHeight(
          min(maxHeight, viewportRect.height),
        ));
      }
      if (adjustedHeight < minHeight) {
        ({ width, height: adjustedHeight } = constrainWidthFromHeight(minHeight));
      }
    }
    return { width, height: adjustedHeight };
  };

  const byWidth = clampByWidth(widthValue);
  const byHeight = clampByHeight(heightValue);
  const deltaWidth = abs(byWidth.width - widthValue) + abs(byWidth.height - heightValue);
  const deltaHeight = abs(byHeight.width - widthValue) + abs(byHeight.height - heightValue);
  return deltaHeight < deltaWidth ? byHeight : byWidth;
}

/** Move only the edges the dragged handle owns. */
function applyDeltaToEdges(params: {
  bounds: Bounds;
  delta: Point;
  handlePosition: HandlePosition;
  viewportRect: Size;
  minSize: Size;
  maxSize: Size;
}): Bounds {
  const { bounds, delta, handlePosition, viewportRect, minSize, maxSize } = params;
  let { left, top, right, bottom } = bounds;
  if (isLeftHandle(handlePosition)) {
    left = clamp(left + delta.x, max(0, right - maxSize.width), right - minSize.width);
  }
  if (isRightHandle(handlePosition)) {
    right = clamp(
      right + delta.x,
      left + minSize.width,
      min(viewportRect.width, left + maxSize.width),
    );
  }
  if (isTopHandle(handlePosition)) {
    top = clamp(top + delta.y, max(0, bottom - maxSize.height), bottom - minSize.height);
  }
  if (isBottomHandle(handlePosition)) {
    bottom = clamp(
      bottom + delta.y,
      top + minSize.height,
      min(viewportRect.height, top + maxSize.height),
    );
  }
  return { left, top, right, bottom };
}

/** Dragging a left or right edge with a locked ratio grows the box about its middle. */
function applyAspectToHorizontalResize(params: {
  bounds: Bounds;
  limits: SizeLimits;
  viewportRect: Size;
  aspectRatio: number;
  handlePosition: HandlePosition;
}): Bounds {
  const { bounds, limits, viewportRect, aspectRatio, handlePosition } = params;
  const { left, top, right, bottom } = bounds;
  const centerY = (top + bottom) / 2;
  const constrained = clampAspectSize({
    widthValue: right - left,
    heightValue: (right - left) / aspectRatio,
    limits,
    viewportRect,
    aspectRatio,
  });
  const halfH = constrained.height / 2;
  let newTop = centerY - halfH;
  let newBottom = centerY + halfH;
  if (newTop < 0) {
    newTop = 0;
    newBottom = constrained.height;
  }
  if (newBottom > viewportRect.height) {
    newBottom = viewportRect.height;
    newTop = newBottom - constrained.height;
  }
  return {
    left: isRightHandle(handlePosition) ? left : right - constrained.width,
    top: newTop,
    right: isRightHandle(handlePosition) ? left + constrained.width : right,
    bottom: newBottom,
  };
}

/** The same, for a top or bottom edge. */
function applyAspectToVerticalResize(params: {
  bounds: Bounds;
  limits: SizeLimits;
  viewportRect: Size;
  aspectRatio: number;
  handlePosition: HandlePosition;
}): Bounds {
  const { bounds, limits, viewportRect, aspectRatio, handlePosition } = params;
  const { left, top, right, bottom } = bounds;
  const centerX = (left + right) / 2;
  const constrained = clampAspectSize({
    widthValue: (bottom - top) * aspectRatio,
    heightValue: bottom - top,
    limits,
    viewportRect,
    aspectRatio,
  });
  const halfW = constrained.width / 2;
  let newLeft = centerX - halfW;
  let newRight = centerX + halfW;
  if (newLeft < 0) {
    newLeft = 0;
    newRight = constrained.width;
  }
  if (newRight > viewportRect.width) {
    newRight = viewportRect.width;
    newLeft = newRight - constrained.width;
  }
  return {
    left: newLeft,
    top: isBottomHandle(handlePosition) ? top : bottom - constrained.height,
    right: newRight,
    bottom: isBottomHandle(handlePosition) ? top + constrained.height : bottom,
  };
}

/** A corner drag pins the opposite corner. */
function applyCornerResize(params: {
  bounds: Bounds;
  width: number;
  height: number;
  handlePosition: HandlePosition;
}): Bounds {
  const { bounds, width, height, handlePosition } = params;
  const { left, top, right, bottom } = bounds;
  if (isRightHandle(handlePosition) && isBottomHandle(handlePosition)) {
    return { left, top, right: left + width, bottom: top + height };
  }
  if (isRightHandle(handlePosition) && isTopHandle(handlePosition)) {
    return { left, top: bottom - height, right: left + width, bottom };
  }
  if (isBottomHandle(handlePosition)) {
    return { left: right - width, top, right, bottom: top + height };
  }
  return { left: right - width, top: bottom - height, right, bottom };
}

/**
 * The whole resize pipeline, and the one function that has to be exact.
 *
 * It is also how a crop is *validated*: `setDefaultCrop` calls it with a zero
 * delta purely to run a candidate rectangle through every clamp. That is why the
 * initial crop, the aspect-ratio adjustment and the viewport-resize path all go
 * through here rather than each fitting the box their own way.
 */
export function computeResizeCrop(options: {
  cropStart: Rect;
  handlePosition: HandlePosition;
  delta: Point;
  viewportRect: Size;
  minSize: Size;
  maxSize: Size;
  aspectRatio?: number;
}): Rect {
  const { cropStart, handlePosition, delta, viewportRect, minSize, maxSize, aspectRatio } = options;
  const limits = resolveSizeLimits({ minSize, maxSize, viewportSize: viewportRect, aspectRatio });
  const { minWidth, minHeight, maxWidth, maxHeight, hasAspect } = limits;

  let { left, top, right, bottom } = applyDeltaToEdges({
    bounds: {
      left: cropStart.x,
      top: cropStart.y,
      right: cropStart.x + cropStart.width,
      bottom: cropStart.y + cropStart.height,
    },
    delta,
    handlePosition,
    viewportRect,
    minSize,
    maxSize,
  });

  if (hasAspect && aspectRatio) {
    if (isCornerHandle(handlePosition)) {
      let tempW = right - left;
      let tempH = tempW / aspectRatio;
      if (
        tempH > bottom - top ||
        top + tempH > viewportRect.height ||
        left + tempW > viewportRect.width
      ) {
        tempH = bottom - top;
        tempW = tempH * aspectRatio;
      }
      const constrained = clampAspectSize({
        widthValue: tempW,
        heightValue: tempH,
        limits,
        viewportRect,
        aspectRatio,
      });
      ({ left, top, right, bottom } = applyCornerResize({
        bounds: { left, top, right, bottom },
        width: constrained.width,
        height: constrained.height,
        handlePosition,
      }));
    } else if (isHorizontalEdgeHandle(handlePosition)) {
      ({ left, top, right, bottom } = applyAspectToHorizontalResize({
        bounds: { left, top, right, bottom },
        limits,
        viewportRect,
        aspectRatio,
        handlePosition,
      }));
    } else if (isVerticalEdgeHandle(handlePosition)) {
      ({ left, top, right, bottom } = applyAspectToVerticalResize({
        bounds: { left, top, right, bottom },
        limits,
        viewportRect,
        aspectRatio,
        handlePosition,
      }));
    }
  }

  // The final fit into the viewport, after the ratio has had its say. Doing this
  // before the aspect branch instead produces a box a few pixels different, and
  // `aria-valuetext` reads it out.
  left = clamp(left, 0, max(0, viewportRect.width - minWidth));
  top = clamp(top, 0, max(0, viewportRect.height - minHeight));
  right = clamp(right, left + minWidth, min(viewportRect.width, left + maxWidth));
  bottom = clamp(bottom, top + minHeight, min(viewportRect.height, top + maxHeight));

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Dragging the box itself: the size never changes, only where it sits. */
export function computeMoveCrop(cropStart: Rect, delta: Point, viewportRect: Size): Rect {
  return {
    x: clamp(cropStart.x + delta.x, 0, viewportRect.width - cropStart.width),
    y: clamp(cropStart.y + delta.y, 0, viewportRect.height - cropStart.height),
    width: cropStart.width,
    height: cropStart.height,
  };
}

/** The crop a cropper opens with, before anything has been dragged. */
export function computeDefaultCropDimensions(
  viewportRect: Size,
  aspectRatio: number | undefined,
  fixedCropArea: boolean,
): Size {
  const targetWidth = viewportRect.width * DEFAULT_VIEWPORT_FILL;
  const targetHeight = viewportRect.height * DEFAULT_VIEWPORT_FILL;
  if (hasAspectRatio(aspectRatio)) {
    if (fixedCropArea) {
      let height = viewportRect.height;
      let width = height * aspectRatio;
      if (width > viewportRect.width) {
        width = viewportRect.width;
        height = width / aspectRatio;
      }
      return { width, height };
    }
    const targetAspect = targetWidth / targetHeight;
    if (aspectRatio > targetAspect) {
      const width = targetWidth;
      return { width, height: width / aspectRatio };
    }
    const height = targetHeight;
    return { width: height * aspectRatio, height };
  }
  if (fixedCropArea) {
    const size = min(viewportRect.width, viewportRect.height);
    return { width: size, height: size };
  }
  return { width: targetWidth, height: targetHeight };
}

/**
 * The rectangle a cropper settles on for a given viewport and set of props.
 *
 * zag spreads this across `setDefaultCrop` and `adjustCropAspectRatio`; it is one
 * function here because the two say the same thing and having them apart is what
 * makes the order easy to get wrong.
 */
export function computeInitialCrop(options: {
  viewportRect: Size;
  aspectRatio?: number;
  cropShape: "rectangle" | "circle";
  fixedCropArea: boolean;
  initialCrop?: Rect;
  minSize: Size;
  maxSize: Size;
}): Rect {
  const { viewportRect, cropShape, fixedCropArea, initialCrop, minSize, maxSize } = options;
  const aspectRatio = resolveCropAspectRatio(cropShape, options.aspectRatio);
  const fit = (rect: Rect): Rect =>
    computeResizeCrop({
      cropStart: rect,
      handlePosition: "se",
      delta: { x: 0, y: 0 },
      viewportRect,
      minSize,
      maxSize,
      aspectRatio,
    });

  if (initialCrop) {
    const { width, height } = fit({ x: 0, y: 0, width: initialCrop.width, height: initialCrop.height });
    const bounds = getMaxBounds({ width, height }, viewportRect);
    const { x, y } = clampPoint(initialCrop, { x: 0, y: 0 }, bounds);
    return { x, y, width, height };
  }

  const defaultSize = computeDefaultCropDimensions(viewportRect, aspectRatio, fixedCropArea);
  const { width, height } = fit({ x: 0, y: 0, ...defaultSize });
  const { x, y } = centerRect({ width, height }, viewportRect);
  return { x, y, width, height };
}

/**
 * Re-fit an existing crop after the aspect ratio or shape changed.
 *
 * Keeps the box where it was — centred on the same point — rather than jumping
 * it back to the middle, which is what makes switching from square to 16:9 feel
 * like a change of shape rather than a reset.
 */
export function adjustCropAspectRatio(options: {
  crop: Rect;
  viewportRect: Size;
  aspectRatio?: number;
  cropShape: "rectangle" | "circle";
  minSize: Size;
  maxSize: Size;
}): Rect {
  const { crop, viewportRect, cropShape, minSize, maxSize } = options;
  const aspectRatio = resolveCropAspectRatio(cropShape, options.aspectRatio);
  if (!isVisibleRect(viewportRect) || !isVisibleRect(crop) || aspectRatio === undefined) {
    return crop;
  }
  if (abs(crop.width / crop.height - aspectRatio) < ASPECT_RATIO_TOLERANCE) return crop;
  const constrained = computeResizeCrop({
    cropStart: crop,
    handlePosition: "se",
    delta: { x: 0, y: 0 },
    viewportRect,
    minSize,
    maxSize,
    aspectRatio,
  });
  if (crop.width === constrained.width && crop.height === constrained.height) return crop;
  const position = centerCropOnPoint(constrained, getCenterPoint(crop), viewportRect);
  return { x: position.x, y: position.y, width: constrained.width, height: constrained.height };
}

/** Arrow keys move the box; the modifier decides how far. zag's three steps. */
export function getKeyboardMoveDelta(key: string, step: number): Point {
  switch (key) {
    case "ArrowLeft":
      return { x: -step, y: 0 };
    case "ArrowRight":
      return { x: step, y: 0 };
    case "ArrowUp":
      return { x: 0, y: -step };
    case "ArrowDown":
      return { x: 0, y: step };
    default:
      return { x: 0, y: 0 };
  }
}

/**
 * Alt+arrow resizes rather than moves, from a nominated handle: zag's
 * `nudgeResizeCrop`.
 *
 * It is a resize like a pointer's, by the step along the arrow's axis, so the
 * aspect ratio holds: an edge moved under a locked ratio grows or shrinks the
 * box about its middle on the other axis. The transcription this replaces, of
 * zag 1.41, had a keyboard path of its own that ignored the ratio, and Alt+Left
 * three times left a square crop 3px narrower than it was tall (#314).
 *
 * The machine nominates `s` for up and down and `e` for left and right.
 */
export function computeKeyboardCrop(
  key: string,
  handlePosition: HandlePosition,
  step: number,
  crop: Rect,
  viewportRect: Size,
  minSize: Size,
  maxSize: Size,
  aspectRatio?: number,
): Rect {
  return computeResizeCrop({
    cropStart: crop,
    handlePosition,
    delta: getKeyboardMoveDelta(key, step),
    viewportRect,
    minSize,
    maxSize,
    aspectRatio,
  });
}

/** zag's: `|cos|` and `|sin|` of the rotation, all the bounding box needs. */
export const getRotationTransform = (rotation: number) => {
  const theta = ((rotation % 360) * PI) / 180;
  return { cos: abs(cos(theta)), sin: abs(sin(theta)) };
};

/** The axis-aligned box of the viewport-sized picture at this zoom and rotation. */
export const computeAABB = (size: Size, zoom: number, cosine: number, sine: number): Size => {
  const w = size.width * zoom;
  const h = size.height * zoom;
  return { width: w * cosine + h * sine, height: w * sine + h * cosine };
};

/**
 * Where the picture may be moved to: its offset from centred, in viewport
 * pixels.
 *
 * At zoom 1 the picture exactly fills the viewport, so there is nowhere to go;
 * zoomed in, it can travel until an edge reaches the viewport's. Under a fixed
 * crop the bound is the crop rather than the viewport: the picture can travel
 * until an edge reaches the crop's, which is what lets a fixed crop pick a part
 * of the picture at zoom 1.
 */
export function clampOffset(params: {
  zoom: number;
  rotation: number;
  viewportSize: Size;
  offset: Point;
  fixedCropArea: boolean;
  crop?: Rect;
}): Point {
  const { zoom, rotation, viewportSize, offset, fixedCropArea, crop } = params;
  const { cos: cosine, sin: sine } = getRotationTransform(rotation);
  const aabb = computeAABB(viewportSize, zoom, cosine, sine);
  if (fixedCropArea && crop) {
    const center = getViewportCenter(viewportSize);
    const low = {
      x: crop.x + crop.width - center.x - aabb.width / 2,
      y: crop.y + crop.height - center.y - aabb.height / 2,
    };
    const high = {
      x: crop.x - center.x + aabb.width / 2,
      y: crop.y - center.y + aabb.height / 2,
    };
    return clampPoint(offset, low, high);
  }
  const extraWidth = max(0, aabb.width - viewportSize.width);
  const extraHeight = max(0, aabb.height - viewportSize.height);
  return clampPoint(
    offset,
    { x: -extraWidth / 2, y: -extraHeight / 2 },
    { x: extraWidth / 2, y: extraHeight / 2 },
  );
}

/** What asked for a zoom, as zag's `ZOOM` and `SET_ZOOM` events carry it. */
export interface ZoomRequest {
  /** A pinch's `scale` counts only when this is `"touch"`. */
  trigger?: "wheel" | "touch" | "keyboard";
  /** A wheel's `deltaY`, or a key's -1 (in) or 1 (out): only its sign is read. */
  delta?: number;
  /** The zoom to go to outright, as `setZoom` and a bound `zoom` ask. */
  zoom?: number;
  /** A pinch's distance over its last distance. */
  scale?: number;
  /** Where to zoom about, in viewport pixels. Defaults to the crop's centre. */
  point?: Point;
  /** How far a pinch's midpoint moved since its last move. */
  panDelta?: Point;
}

/**
 * A zoom, and the offset that goes with it: zag's `updateZoom`.
 *
 * The point zoomed about stays where it is on screen, so the offset scales with
 * the zoom about that point. Zooming in is never clamped (it cannot uncover
 * anything); zooming out is, so the picture still covers the viewport, or under
 * a fixed crop the crop. A pinch's pan is added and clamped either way. A wheel
 * or a key steps by `zoomStep`, in whichever direction the sign of `delta` says;
 * a pinch multiplies by its scale (held within 0.5 to 2) raised to
 * `zoomSensitivity`.
 *
 * `null` when nothing changes. The zoom is unrounded, as zag's is; the component
 * rounds what it keeps.
 */
export function computeZoom(options: {
  request: ZoomRequest;
  zoom: number;
  offset: Point;
  crop: Rect;
  rotation: number;
  viewportRect: Size;
  fixedCropArea: boolean;
  minZoom: number;
  maxZoom: number;
  zoomStep: number;
  zoomSensitivity: number;
}): { zoom: number; offset: Point } | null {
  const { request, zoom: currentZoom, offset: currentOffset, crop, rotation } = options;
  const { viewportRect, fixedCropArea, minZoom, maxZoom } = options;
  const { delta, zoom: targetZoom, scale, panDelta } = request;
  const point = request.point ?? getCenterPoint(crop);
  const step = abs(options.zoomStep);
  const sensitivity = max(0, options.zoomSensitivity);

  const nextZoom = (() => {
    if (typeof targetZoom === "number") return clamp(targetZoom, minZoom, maxZoom);
    if (request.trigger === "touch" && typeof scale === "number") {
      const clampedScale = clamp(scale, 0.5, 2);
      const factor = sensitivity > 0 ? clampedScale ** sensitivity : clampedScale;
      return clamp(currentZoom * factor, minZoom, maxZoom);
    }
    if (typeof delta === "number") {
      return clamp(currentZoom + step * (Math.sign(delta) < 0 ? 1 : -1), minZoom, maxZoom);
    }
    return null;
  })();
  if (nextZoom === null) return null;

  const clamped = (zoom: number, offset: Point) =>
    clampOffset({ zoom, rotation, viewportSize: viewportRect, offset, fixedCropArea, crop });

  if (nextZoom === currentZoom) {
    if (!panDelta) return null;
    return { zoom: currentZoom, offset: clamped(currentZoom, addPoints(currentOffset, panDelta)) };
  }

  const { width: viewportWidth, height: viewportHeight } = viewportRect;
  const { x: centerX, y: centerY } = getViewportCenter(viewportRect);
  const zoomRatio = nextZoom / currentZoom;
  let nextOffset: Point = {
    x: (1 - zoomRatio) * (point.x - centerX) + zoomRatio * currentOffset.x,
    y: (1 - zoomRatio) * (point.y - centerY) + zoomRatio * currentOffset.y,
  };

  if (panDelta) {
    nextOffset = clamped(nextZoom, addPoints(nextOffset, panDelta));
  } else if (nextZoom < currentZoom) {
    if (fixedCropArea) {
      nextOffset = clamped(nextZoom, nextOffset);
    } else {
      // zag's own clamp here rather than `clampOffset`: the same bounds, read
      // off the unrotated picture.
      const scaled = scaleSize(viewportRect, nextZoom);
      if (scaled.width <= viewportWidth) nextOffset.x = 0;
      else {
        const minX = viewportWidth - centerX - scaled.width / 2;
        const maxX = scaled.width / 2 - centerX;
        nextOffset.x = max(minX, min(maxX, nextOffset.x));
      }
      if (scaled.height <= viewportHeight) nextOffset.y = 0;
      else {
        const minY = viewportHeight - centerY - scaled.height / 2;
        const maxY = scaled.height / 2 - centerY;
        nextOffset.y = max(minY, min(maxY, nextOffset.y));
      }
    }
  }

  return { zoom: nextZoom, offset: nextOffset };
}

/**
 * The crop after its viewport changed size: zag's `resizeViewport`.
 *
 * Scaled with the viewport, each axis by its own factor, then fitted to the
 * size bounds and the ratio in the new viewport and moved back inside it. The
 * viewport keeps the picture's shape, so the two factors agree to within the
 * layout's rounding, and a crop narrowed and widened again comes back to its
 * size (#316). The
 * picture's offset is left as it was, as zag leaves it.
 */
export function computeViewportResize(options: {
  crop: Rect;
  previous: Size;
  next: Size;
  aspectRatio?: number;
  cropShape: "rectangle" | "circle";
  minSize: Size;
  maxSize: Size;
}): Rect {
  const { crop, previous, next, cropShape, minSize, maxSize } = options;
  const scale = { x: next.width / previous.width, y: next.height / previous.height };
  const constrained = computeResizeCrop({
    cropStart: scaleRect(crop, scale),
    handlePosition: "se",
    delta: ZERO_POINT,
    viewportRect: next,
    minSize,
    maxSize,
    aspectRatio: resolveCropAspectRatio(cropShape, options.aspectRatio),
  });
  const { x, y } = clampPoint(constrained, ZERO_POINT, getMaxBounds(constrained, next));
  return { x, y, width: constrained.width, height: constrained.height };
}

// ── The picture's own pixels ────────────────────────────────────────────────

/**
 * What maps the viewport back to the picture, as zag's `getCropExportParams`
 * gathers it. `imageRect` is the image element's box inside the viewport, read
 * from its offsets as zag reads it (whole pixels), and `naturalSize` the
 * picture's own size.
 */
export interface CropExportParams {
  crop: Rect;
  zoom: number;
  offset: Point;
  rotation: number;
  flip: { horizontal: boolean; vertical: boolean };
  imageRect: Rect;
  naturalSize: Size;
}

/** A 2D affine matrix, in canvas order: `a b c d e f`. */
export interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** zag's `getImageTransform`: the image's zoom, rotation, flip and offset. */
export function getImageTransform(params: CropExportParams): Matrix {
  const { zoom, offset, rotation, flip } = params;
  const theta = ((rotation % 360) * PI) / 180;
  const safeZoom = zoom > 0 ? zoom : 1;
  const scaleX = safeZoom * (flip.horizontal ? -1 : 1);
  const scaleY = safeZoom * (flip.vertical ? -1 : 1);
  return {
    a: cos(theta) * scaleX,
    b: sin(theta) * scaleX,
    c: -sin(theta) * scaleY,
    d: cos(theta) * scaleY,
    e: offset.x,
    f: offset.y,
  };
}

/** zag's `getNaturalToViewportMatrix`: from the picture's pixels to the viewport's. */
export function getNaturalToViewportMatrix(params: CropExportParams): Matrix {
  const { imageRect, naturalSize } = params;
  const transform = getImageTransform(params);
  const imageWidth = imageRect.width > 0 ? imageRect.width : naturalSize.width || 1;
  const imageHeight = imageRect.height > 0 ? imageRect.height : naturalSize.height || 1;
  const naturalWidth = naturalSize.width || imageWidth;
  const naturalHeight = naturalSize.height || imageHeight;
  const scaleX = imageWidth / naturalWidth;
  const scaleY = imageHeight / naturalHeight;
  const a = transform.a * scaleX;
  const b = transform.b * scaleX;
  const c = transform.c * scaleY;
  const d = transform.d * scaleY;
  const centerX = imageRect.x + imageWidth / 2;
  const centerY = imageRect.y + imageHeight / 2;
  const naturalCenterX = naturalWidth / 2;
  const naturalCenterY = naturalHeight / 2;
  return {
    a,
    b,
    c,
    d,
    e: centerX + transform.e - a * naturalCenterX - c * naturalCenterY,
    f: centerY + transform.f - b * naturalCenterX - d * naturalCenterY,
  };
}

const transformPoint = (matrix: Matrix, point: Point): Point => ({
  x: matrix.a * point.x + matrix.c * point.y + matrix.e,
  y: matrix.b * point.x + matrix.d * point.y + matrix.f,
});

function invertMatrix(matrix: Matrix): Matrix {
  const determinant = matrix.a * matrix.d - matrix.b * matrix.c;
  return {
    a: matrix.d / determinant,
    b: -matrix.b / determinant,
    c: -matrix.c / determinant,
    d: matrix.a / determinant,
    e: (matrix.c * matrix.f - matrix.d * matrix.e) / determinant,
    f: (matrix.b * matrix.e - matrix.a * matrix.f) / determinant,
  };
}

/** zag's `getCropSourceRect`: the crop's corners mapped back to the picture, and the box around them. */
export function getCropSourceRect(params: CropExportParams): Rect {
  const { crop } = params;
  const inverse = invertMatrix(getNaturalToViewportMatrix(params));
  const points = [
    { x: crop.x, y: crop.y },
    { x: crop.x + crop.width, y: crop.y },
    { x: crop.x + crop.width, y: crop.y + crop.height },
    { x: crop.x, y: crop.y + crop.height },
  ].map((point) => transformPoint(inverse, point));
  let minX = points[0]!.x;
  let maxX = points[0]!.x;
  let minY = points[0]!.y;
  let maxY = points[0]!.y;
  for (const point of points) {
    minX = min(minX, point.x);
    maxX = max(maxX, point.x);
    minY = min(minY, point.y);
    maxY = max(maxY, point.y);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** The area as zag's `getCropData()` gives it: the source rectangle, rounded to whole pixels. */
export function computeCropArea(params: CropExportParams): Rect {
  const rect = getCropSourceRect(params);
  return {
    x: round(rect.x),
    y: round(rect.y),
    width: round(rect.width),
    height: round(rect.height),
  };
}

/** zag's `getNaturalCropSize`: how big the crop is in the picture's pixels, at least 1 by 1. */
export function getNaturalCropSize(params: CropExportParams): Size {
  const { crop, zoom, imageRect, naturalSize } = params;
  const safeZoom = zoom > 0 ? zoom : 1;
  const imageWidth = imageRect.width > 0 ? imageRect.width : naturalSize.width || 1;
  const imageHeight = imageRect.height > 0 ? imageRect.height : naturalSize.height || 1;
  const scaleX = (naturalSize.width || imageWidth) / imageWidth / safeZoom;
  const scaleY = (naturalSize.height || imageHeight) / imageHeight / safeZoom;
  return {
    width: max(1, round(crop.width * scaleX)),
    height: max(1, round(crop.height * scaleY)),
  };
}

/** zag's `getCropOutputSize`: the natural size, scaled down to fit `maxSize` if one is given. */
export function getCropOutputSize(params: CropExportParams, maxSize?: Size): Size {
  const size = getNaturalCropSize(params);
  if (!maxSize) return size;
  const scale = min(1, max(1, maxSize.width) / size.width, max(1, maxSize.height) / size.height);
  return {
    width: max(1, round(size.width * scale)),
    height: max(1, round(size.height * scale)),
  };
}

/**
 * zag's `applyCropExportTransform`: sets a canvas of `outputSize` up so that
 * drawing the picture at its origin draws the crop's part of it into the canvas.
 */
export function applyCropExportTransform(
  ctx: { setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void },
  params: CropExportParams,
  outputSize: Size,
): void {
  const { crop } = params;
  const matrix = getNaturalToViewportMatrix(params);
  const scaleX = outputSize.width / crop.width;
  const scaleY = outputSize.height / crop.height;
  ctx.setTransform(
    matrix.a * scaleX,
    matrix.b * scaleY,
    matrix.c * scaleX,
    matrix.d * scaleY,
    (matrix.e - crop.x) * scaleX,
    (matrix.f - crop.y) * scaleY,
  );
}
