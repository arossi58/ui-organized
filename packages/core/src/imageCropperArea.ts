// When the ImageCropper's four libraries tell a page which part of the picture
// is chosen (#311): `onAreaChange(area, getCroppedImage)`.
//
// The area itself comes from the machine. React, Svelte and Vue read zag's
// `getCropData()`, and Angular works the same rectangle out from its own state
// with the same arithmetic. What zag does not have is an end: its crop and zoom
// callbacks fire on every pointer move. So when to report is decided here, once,
// and all four follow the same rules, which is what lets the parity gate
// compare their calls.
//
// The area is reported
// - once the picture has loaded and the crop is laid out on it, and again for
//   each new picture, even when the numbers come out the same (the crop can be
//   laid out after the load: React's machine does it a render later, so the
//   wrappers also pass on the machine's crop changes, `cropMoved`);
// - when a drag, resize, pan or pinch that began in the cropper ends
//   (`pointerup`, `pointercancel`, `touchend`, `touchcancel`);
// - after each key press inside the cropper;
// - once the wheel has rested over the cropper for `IMAGE_CROPPER_WHEEL_REST_MS`;
// - after the page sets a new zoom, when the wrapper says so (`changed`);
// and each time only if the rounded area differs from the last one reported.
// Nothing is reported while a gesture is under way.
//
// Each check runs after the event that asked for it has been handled, not at
// it: the listeners here are on the window in the capture phase, ahead of every
// handler that moves anything, and the check is deferred to a later task (or,
// in React, the next commit). Before an event is handled, any check still owed
// from the last one runs first, so two quick key presses are always reported as
// two areas, in order, never folded into one.

const IMAGE = '[data-scope="image-cropper"][data-part="image"]';

/** The part of the picture inside the crop box, in the picture's own pixels, rounded as zag rounds it. */
export interface ImageCropperArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** As much of zag's image cropper API as `readImageCropperArea` reads. */
export interface ImageCropperAreaApi {
  readonly naturalSize: { readonly width: number; readonly height: number };
  readonly crop: { readonly width: number; readonly height: number };
  getCropData(): ImageCropperArea;
}

/**
 * The area as React, Svelte and Vue read it: the four numbers of zag's
 * `getCropData()`, rounded there, once there is a picture and a crop on it.
 */
export function readImageCropperArea(api: ImageCropperAreaApi): ImageCropperArea | null {
  const { naturalSize, crop } = api;
  if (!(naturalSize.width > 0 && naturalSize.height > 0)) return null;
  if (!(crop.width > 0 && crop.height > 0)) return null;
  const { x, y, width, height } = api.getCropData();
  return { x, y, width, height };
}

/**
 * How long the wheel has to rest before a wheel zoom counts as finished.
 *
 * A turn of a mouse wheel arrives as notches tens of milliseconds apart, and a
 * trackpad's scroll as a stream of events a frame apart with a momentum tail;
 * reporting each would report a zoom on its way somewhere. 150 ms bridges both
 * and still reads as immediate once the hand stops.
 */
export const IMAGE_CROPPER_WHEEL_REST_MS = 150;

// Core compiles without the DOM lib, so the shapes used here are structural.
interface AreaEvent {
  readonly target: unknown;
  readonly touches?: { readonly length: number };
}

type AreaListener = (event: AreaEvent) => void;

interface AreaEventTarget {
  addEventListener(type: string, listener: AreaListener, options: AddOptions): void;
  removeEventListener(type: string, listener: AreaListener, options: RemoveOptions): void;
}

interface AddOptions {
  capture: boolean;
  passive?: boolean;
}

interface RemoveOptions {
  capture: boolean;
}

interface CropperImage {
  readonly complete: boolean;
  readonly naturalWidth: number;
  matches(selector: string): boolean;
}

/** The cropper's root element. */
export interface ImageCropperAreaRoot extends AreaEventTarget {
  contains(node: unknown): boolean;
  querySelector(selector: string): unknown;
  readonly ownerDocument: { readonly defaultView: unknown } | null;
}

/** What each library hands the tracker. */
export interface ImageCropperAreaSource {
  /** The area as the machine has it now, or `null` while there is none (no picture, or no crop). */
  read(): ImageCropperArea | null;
  /** Called with each area to report. */
  report(area: ImageCropperArea): void;
  /**
   * Run `check` once the library has caught up with the event just handled.
   * Defaults to a new task, which is enough wherever the machine's state is
   * current as soon as it is set. React's is the next commit (see its wrapper).
   */
  defer?(check: () => void): void;
}

export interface ImageCropperAreaTracker {
  /** The page set a new zoom: report the area once the machine has followed it. */
  changed(): void;
  /**
   * The machine moved the crop, as its `onCropChange` says. Reports a picture
   * still waiting for its first area, once the crop is laid out on it; every
   * other move waits for the end of its change.
   */
  cropMoved(): void;
  /** Stop listening. */
  stop(): void;
}

interface Clock {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

const sameArea = (a: ImageCropperArea, b: ImageCropperArea) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

const isLoadedImage = (value: unknown): value is CropperImage =>
  !!value &&
  typeof (value as CropperImage).matches === "function" &&
  (value as CropperImage).matches(IMAGE) &&
  (value as CropperImage).complete &&
  (value as CropperImage).naturalWidth > 0;

/**
 * Report the cropper's area by the rules above. Call it once the root exists,
 * before its picture can have loaded where possible; a picture that already has
 * is laid out and reported at once. Returns the tracker.
 */
export function trackImageCropperArea(
  root: ImageCropperAreaRoot,
  source: ImageCropperAreaSource,
): ImageCropperAreaTracker {
  const clock = globalThis as unknown as Clock;
  const defer = source.defer ?? ((check: () => void) => void clock.setTimeout(check, 0));
  const win = (root.ownerDocument?.defaultView ?? null) as AreaEventTarget | null;

  let last: ImageCropperArea | null = null;
  /** A picture has just been laid out, so the next area is reported whatever it is. */
  let fresh = false;
  /** A check is owed. */
  let owed = false;
  /** The wheel's rest timer, while it runs. */
  let wheel: unknown;
  /** A pointer, or a touch, went down in the cropper and has not yet come up. */
  let pointer = false;
  let touch = false;
  let stopped = false;

  const check = () => {
    if (!owed || stopped) return;
    owed = false;
    const area = source.read();
    if (!area) return;
    if (!fresh && last && sameArea(area, last)) return;
    fresh = false;
    last = { x: area.x, y: area.y, width: area.width, height: area.height };
    source.report({ ...last });
  };

  const soon = () => {
    owed = true;
    defer(check);
  };

  /** Run what is owed before the next event moves anything. */
  const settle = () => {
    if (wheel !== undefined) {
      clock.clearTimeout(wheel);
      wheel = undefined;
      owed = true;
    }
    check();
  };

  const inside = (target: unknown) => !!target && root.contains(target);

  const onLoad: AreaListener = ({ target }) => {
    if (!isLoadedImage(target)) return;
    fresh = true;
    soon();
  };
  const onPointerDown: AreaListener = ({ target }) => {
    settle();
    pointer = inside(target);
  };
  const onPointerUp: AreaListener = () => {
    if (!pointer) return;
    pointer = false;
    settle();
    soon();
  };
  const onTouchStart: AreaListener = ({ target }) => {
    settle();
    if (inside(target)) touch = true;
  };
  const onTouchEnd: AreaListener = ({ touches }) => {
    if (!touch) return;
    if (!touches || touches.length === 0) touch = false;
    settle();
    soon();
  };
  const onKeyDown: AreaListener = ({ target }) => {
    settle();
    if (inside(target)) soon();
  };
  const onWheel: AreaListener = ({ target }) => {
    // A check owed by something else runs first; the wheel's own waits on.
    check();
    if (!inside(target)) return;
    if (wheel !== undefined) clock.clearTimeout(wheel);
    wheel = clock.setTimeout(() => {
      wheel = undefined;
      soon();
    }, IMAGE_CROPPER_WHEEL_REST_MS);
  };

  const capture = { capture: true };
  const windowListeners: [string, AreaListener, AddOptions][] = [
    ["pointerdown", onPointerDown, capture],
    ["pointerup", onPointerUp, capture],
    ["pointercancel", onPointerUp, capture],
    ["touchstart", onTouchStart, { capture: true, passive: true }],
    ["touchend", onTouchEnd, capture],
    ["touchcancel", onTouchEnd, capture],
    ["keydown", onKeyDown, capture],
    ["wheel", onWheel, { capture: true, passive: true }],
  ];
  root.addEventListener("load", onLoad, capture);
  for (const [type, listener, options] of windowListeners) {
    win?.addEventListener(type, listener, options);
  }

  if (isLoadedImage(root.querySelector(IMAGE))) {
    fresh = true;
    soon();
  }

  return {
    changed: soon,
    cropMoved() {
      if (fresh) soon();
    },
    stop() {
      stopped = true;
      if (wheel !== undefined) clock.clearTimeout(wheel);
      root.removeEventListener("load", onLoad, capture);
      for (const [type, listener] of windowListeners) {
        win?.removeEventListener(type, listener, capture);
      }
    },
  };
}
