import {
  ApplicationRef,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { imageCropperStyles, type ControlSize, type ImageCropperVariants } from "@ui-organized/core";
import {
  IMAGE_CROPPER_RATIO,
  roundZoom,
  trackImageCropperArea,
  type ImageCropperAreaTracker,
} from "@ui-organized/core/image-cropper";
import { UioPart, stateFlag } from "../part.js";
import { nextMachineId } from "../part-ids.js";
import { flushNow } from "../overlay/flush.js";
import {
  CROP_HANDLES,
  ZERO_POINT,
  addPoints,
  adjustCropAspectRatio,
  applyCropExportTransform,
  clampOffset,
  computeCropArea,
  computeInitialCrop,
  computeKeyboardCrop,
  computeMoveCrop,
  computeResizeCrop,
  computeViewportResize,
  computeZoom,
  getCropOutputSize,
  getKeyboardMoveDelta,
  getMidpoint,
  getTouchDistance,
  isSameSize,
  isVisibleRect,
  resolveCropAspectRatio,
  roundRect,
  subtractPoints,
  type CropExportParams,
  type HandlePosition,
  type Point,
  type Rect,
  type Size,
  type ZoomRequest,
} from "./crop-geometry.js";

export type ImageCropperSize = ControlSize;
export type CropShape = NonNullable<ImageCropperVariants["cropShape"]>;
export type CropRect = Rect;

/**
 * The part of the picture inside the crop box, in the picture's own pixels:
 * `x` and `y` from its top-left corner, however it is zoomed or panned, rounded
 * to whole pixels. What a server needs to crop the original file.
 */
export type ImageCropperArea = Rect;

/** What `getCroppedImage` takes. Every option has a default. */
export interface CroppedImageOptions {
  /** The image's format, such as `"image/jpeg"`. Defaults to `"image/png"`. */
  type?: string;
  /** From 0 to 1, for a lossy `type` such as `"image/jpeg"`. Defaults to 1. */
  quality?: number;
  /**
   * The largest the image may be. A bigger area is scaled down to fit, keeping
   * its shape. Without it, the image is the area's own size.
   */
  maxSize?: Size;
  /** `"blob"` for a `Blob`, or `"dataUrl"` for a data URL. Defaults to `"blob"`. */
  output?: "blob" | "dataUrl";
}

/**
 * Draws the part of the picture inside the crop box, as the box is when it is
 * called. Resolves to `null` when the picture cannot be drawn: before it has
 * loaded, or from another origin that does not allow it (CORS).
 */
export type GetCroppedImage = (options?: CroppedImageOptions) => Promise<Blob | string | null>;

/** What `areaChange` hands back. */
export interface ImageCropperAreaChange {
  area: ImageCropperArea;
  getCroppedImage: GetCroppedImage;
}

/** zag's crop bounds, none of which the library exposes as props. */
const MIN_SIZE: Size = { width: 40, height: 40 };
const MAX_SIZE: Size = { width: Number.POSITIVE_INFINITY, height: Number.POSITIVE_INFINITY };

/** zag's nudge ladder: plain, with Shift, with Ctrl or Cmd. */
const NUDGE_STEP = 1;
const NUDGE_STEP_SHIFT = 10;
const NUDGE_STEP_CTRL = 50;

const DEFAULT_MIN_ZOOM = 1;
const DEFAULT_MAX_ZOOM = 5;
const ZOOM_STEP = 0.1;
/** A pinch zooms by its scale raised to this. zag's. */
const ZOOM_SENSITIVITY = 2;

/** The instructions the selection carries, verbatim from the machine. */
const SELECTION_INSTRUCTIONS =
  "Use arrow keys to move the crop. Hold Alt with arrow keys to resize width or height. " +
  "Press plus or minus to zoom.";

const toPx = (value: number) => `${value}px`;

/**
 * The viewport as last measured, corner included: zag reads a pinch's midpoint
 * against the corner it measured, not against a fresh one.
 */
interface ViewportRect extends Size {
  left: number;
  top: number;
}

const touchPoints = (touches: TouchList): Point[] =>
  Array.from(touches, (touch) => ({ x: touch.clientX, y: touch.clientY }));

/** zag's `getHandlePositionStyles`, which places each handle on its own edge. */
const HANDLE_STYLES: Record<HandlePosition, string> = {
  n: "position: absolute; cursor: n-resize; width: 96%; top: 0px; left: 50%; translate: -50% -50%;",
  e: "position: absolute; cursor: e-resize; height: 96%; right: 0px; top: 50%; translate: 50% -50%;",
  s: "position: absolute; cursor: s-resize; width: 96%; bottom: 0px; left: 50%; translate: -50% 50%;",
  w: "position: absolute; cursor: w-resize; height: 96%; left: 0px; top: 50%; translate: -50% -50%;",
  ne: "position: absolute; cursor: ne-resize; top: 0px; right: 0px; translate: 50% -50%;",
  se: "position: absolute; cursor: se-resize; bottom: 0px; right: 0px; translate: 50% 50%;",
  sw: "position: absolute; cursor: sw-resize; bottom: 0px; left: 0px; translate: -50% 50%;",
  nw: "position: absolute; cursor: nw-resize; top: 0px; left: 0px; translate: -50% -50%;",
};

/**
 * A crop box over an image, draggable and resizable.
 *
 * ```html
 * <div uioImageCropper src="/photo.png" [aspectRatio]="1" (cropChange)="crop = $event"></div>
 * ```
 *
 * ── Nothing here is true until the viewport has a width ─────────────────────
 *
 * The crop rectangle is derived from the *laid-out* viewport — 80% of it,
 * centred, then fitted to the aspect ratio and the size bounds — and it reaches
 * assistive technology as `aria-valuenow`, `aria-valuemax` and an
 * `aria-valuetext` that reads the rectangle out in pixels. So the arithmetic has
 * to land on the same numbers React does rather than on a sensible box of its
 * own, which is why `crop-geometry.ts` is a transcription of zag's rather than a
 * re-derivation, and why it is checked against rectangles captured from a
 * running React cropper.
 *
 * Before the measurement lands the crop is zero-sized, `data-measured` is absent
 * and the selection is `visibility: hidden` — the same first frame the other
 * three libraries render, and the reason a browser scenario has to wait for
 * `[data-measured]` before comparing anything.
 *
 * ── The viewport takes the picture's shape ──────────────────────────────────
 *
 * The stylesheet sizes it from `--image-cropper-ratio`, which the other three
 * write from core's `trackImageCropperFit` and this writes from `naturalSize`.
 * Until the picture loads the viewport is out of the layout and has no box, so
 * nothing is measured against a shape the picture will not keep. Each load lays
 * the crop out afresh, as zag's `SET_NATURAL_SIZE` does, after rendering the
 * new shape so that the measurement reads it.
 *
 * ── The picture moves too ───────────────────────────────────────────────────
 *
 * Zoomed in, the picture is panned by dragging it (anywhere in the viewport
 * but the crop box), and every zoom keeps a point still: the pointer's for the
 * wheel, the fingers' midpoint for a pinch, the crop's centre for a key or a
 * new `zoom`. The offset reaches the page as `--image-offset-x`/`-y` and the
 * image's transform. The rules are zag 1.49's (`clampOffset` and `computeZoom`
 * in `crop-geometry.ts`), and the parity gate holds them to React's numbers. The
 * wheel is the cropper's while it rests over the viewport: it zooms, and the
 * page does not scroll, even at the zoom's limit, as in zag.
 *
 * When the viewport changes size, a window narrowed say, the crop is scaled
 * with it and kept inside it (`computeViewportResize`). The pan is left as it
 * was, as zag leaves it.
 *
 * ── What the page is told ───────────────────────────────────────────────────
 *
 * `cropChange` follows the box on screen. `areaChange` says which part of the
 * picture it holds, in the picture's own pixels, at the end of each change, by
 * the rules in core's `trackImageCropperArea`, which the other three follow
 * too. The area is zag's `getCropData()` worked out from this state
 * (`computeCropArea`), and `getCroppedImage` draws it as zag's does, so the
 * numbers and the image match React's.
 *
 * ── `fixedCropArea` disables, it does not remove ────────────────────────────
 *
 * The handles stay in the DOM and take `data-disabled`, so the box keeps its
 * shape and its outline. The selection keeps its tab stop and is not
 * `aria-disabled`, as in zag 1.49: what moves under a fixed crop is the
 * picture, dragged anywhere in the viewport, the crop box included, or moved
 * by the arrow keys. It travels until its edge meets the crop's, so a fixed
 * crop can choose a part of the picture even at zoom 1.
 */
@Component({
  selector: "div[uioImageCropper]",
  standalone: true,
  exportAs: "uioImageCropper",
  template: `
    @if (label(); as text) {
      <span class="field__label">{{ text }}</span>
    }

    <div
      class="image-cropper__viewport"
      data-scope="image-cropper"
      data-part="viewport"
      role="presentation"
      [id]="partId('viewport')"
      [attr.data-ownedby]="rootId"
      [attr.data-disabled]="flag(fixedCropArea())"
      [attr.style]="viewportStyle()"
      (pointerdown)="onViewportPointerDown($event)"
    >
      <img
        class="image-cropper__image"
        data-scope="image-cropper"
        data-part="image"
        draggable="false"
        role="presentation"
        aria-hidden="true"
        [id]="partId('image')"
        [attr.alt]="alt()"
        [attr.src]="src()"
        [attr.data-ownedby]="partId('viewport')"
        [attr.data-ready]="flag(imageReady())"
        [attr.style]="imageStyle()"
        (load)="onImageLoad($event)"
      />

      <div
        class="image-cropper__selection"
        data-scope="image-cropper"
        data-part="selection"
        role="slider"
        aria-roledescription="2d slider"
        aria-valuemin="0"
        [id]="partId('selection')"
        tabindex="0"
        [attr.aria-label]="selectionLabel()"
        [attr.aria-valuemax]="valueMax()"
        [attr.aria-valuenow]="rounded().x"
        [attr.aria-valuetext]="valueText()"
        [attr.aria-description]="SELECTION_INSTRUCTIONS"
        [attr.data-disabled]="flag(fixedCropArea())"
        [attr.data-shape]="cropShape()"
        [attr.data-measured]="flag(measured())"
        [attr.data-dragging]="flag(dragging())"
        [attr.data-panning]="flag(panning())"
        [attr.style]="selectionStyle()"
        (pointerdown)="onSelectionPointerDown($event)"
        (keydown)="onSelectionKeydown($event)"
      >
        @if (showGrid()) {
          <div
            class="image-cropper__grid"
            data-scope="image-cropper"
            data-part="grid"
            aria-hidden="true"
            data-axis="horizontal"
            [attr.data-dragging]="flag(dragging())"
            [attr.data-panning]="flag(panning())"
            [attr.style]="gridStyle('horizontal')"
          ></div>
          <div
            class="image-cropper__grid"
            data-scope="image-cropper"
            data-part="grid"
            aria-hidden="true"
            data-axis="vertical"
            [attr.data-dragging]="flag(dragging())"
            [attr.data-panning]="flag(panning())"
            [attr.style]="gridStyle('vertical')"
          ></div>
        }
        <!--
          Rendered even when the crop area is fixed: zag disables the handles
          rather than removing them, so the box keeps its outline.
        -->
        @for (position of HANDLES; track position) {
          <div
            data-scope="image-cropper"
            data-part="handle"
            aria-hidden="true"
            role="presentation"
            [class]="handleClass(position)"
            [id]="partId('handle:' + position)"
            [attr.data-position]="position"
            [attr.data-disabled]="flag(fixedCropArea())"
            [attr.style]="handleStyle(position)"
            (pointerdown)="onHandlePointerDown($event, position)"
          ></div>
        }
      </div>
    </div>

    @if (helperText(); as text) {
      <span class="field__description">{{ text }}</span>
    }
  `,
  host: {
    "[class]": "hostClass()",
    "[id]": "rootId",
    role: "group",
    "aria-roledescription": "Image cropper",
    "aria-label": "Image cropper",
    "aria-live": "polite",
    "[attr.aria-description]": "description()",
    "[attr.aria-controls]": "controls()",
    "[attr.aria-busy]": "imageReady() ? null : 'true'",
    "[attr.data-fixed]": "flag(fixedCropArea())",
    "[attr.data-shape]": "cropShape()",
    "[attr.data-pinch]": "flag(pinching())",
    "[attr.data-dragging]": "flag(dragging())",
    "[attr.data-panning]": "flag(panning())",
    "[attr.style]": "rootStyle()",
  },
})
export class UioImageCropper extends UioPart {
  readonly scope = "image-cropper";
  readonly part = "root";

  readonly src = input("");
  readonly alt = input("");
  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** The box the editor opens with. Defaults to the largest centred one. */
  readonly initialCrop = input<CropRect | undefined>(undefined);
  /** Locks the box to a ratio, e.g. `1` for square. */
  readonly aspectRatio = input<number | undefined>(undefined);
  readonly cropShape = input<CropShape>("rectangle");
  readonly cropChange = output<CropRect>();
  /**
   * The part of the picture the crop box holds, in the picture's own pixels,
   * and `getCroppedImage` to draw it. Emitted once the picture has loaded and
   * the box is laid out on it (again for a new `src`), then at the end of each
   * change: when a drag, resize, pan or pinch ends, after each key press that
   * moves, resizes, zooms or pans, once the wheel rests after zooming, and
   * after a new `zoom` from the page. Only when the area changed; `cropChange`
   * is the one that follows a drag as it moves.
   */
  readonly areaChange = output<ImageCropperAreaChange>();
  /** Uncontrolled until something binds it — see `UioSwitch`. */
  readonly zoom = model(1);
  readonly zoomChange = output<number>();
  readonly minZoom = input<number | undefined>(undefined);
  readonly maxZoom = input<number | undefined>(undefined);
  readonly showGrid = input(true, { transform: booleanAttribute });
  readonly fixedCropArea = input(false, { transform: booleanAttribute });
  readonly size = input<ImageCropperSize>("md");

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly appRef = inject(ApplicationRef);

  protected readonly flag = stateFlag;
  protected readonly HANDLES = CROP_HANDLES;
  protected readonly SELECTION_INSTRUCTIONS = SELECTION_INSTRUCTIONS;

  private readonly machine = nextMachineId();
  protected readonly rootId = `image-cropper:${this.machine}`;
  protected partId(part: string): string {
    return `${this.rootId}:${part}`;
  }

  protected readonly hostClass = computed(() =>
    imageCropperStyles({ size: this.size(), cropShape: this.cropShape() }),
  );

  private readonly viewportRect = signal<ViewportRect>({ width: 0, height: 0, left: 0, top: 0 });
  private readonly naturalSize = signal<Size>({ width: 0, height: 0 });
  private readonly crop = signal<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  /** The picture's offset from centred, in viewport pixels. */
  private readonly offset = signal<Point>(ZERO_POINT);
  protected readonly dragging = signal(false);
  protected readonly panning = signal(false);
  /** How far apart a pinch's fingers were at its last move; `null` with no pinch. */
  private readonly pinchDistance = signal<number | null>(null);
  private pinchMidpoint: Point | null = null;
  protected readonly pinching = computed(() => this.pinchDistance() !== null);

  protected readonly imageReady = computed(() => isVisibleRect(this.naturalSize()));
  protected readonly measured = computed(
    () => isVisibleRect(this.viewportRect()) && isVisibleRect(this.crop()),
  );
  protected readonly rounded = computed(() => roundRect(this.crop()));

  private readonly resolvedZoom = computed(() =>
    Math.min(
      Math.max(this.zoom(), this.minZoom() ?? DEFAULT_MIN_ZOOM),
      this.maxZoom() ?? DEFAULT_MAX_ZOOM,
    ),
  );

  protected readonly controls = computed(
    () => `${this.partId("viewport")} ${this.partId("selection")}`,
  );

  /**
   * The live region's text, and the only place `zoom` is readable at all.
   *
   * Two branches, both the machine's: an image that has not loaded reports that
   * it is loading, and one that has reports the crop in whole pixels. The zoom
   * is written to two decimal places and the rotation is always zero — the
   * library exposes no rotation prop in any of the four packages.
   */
  protected readonly description = computed(() => {
    if (!this.imageReady()) return "Image cropper preview loading";
    const crop = this.rounded();
    const zoom = this.resolvedZoom();
    const zoomText = Number.isFinite(zoom) ? `${zoom.toFixed(2)}x zoom` : "default zoom";
    return (
      `Image cropper preview, ${zoomText}, 0 degrees rotation. ` +
      `Crop positioned at ${crop.x}px from the left and ${crop.y}px from the top ` +
      `with a size of ${crop.width}px by ${crop.height}px.`
    );
  });

  protected readonly selectionLabel = computed(
    () => `Crop selection area (${this.cropShape() === "circle" ? "circle" : "rectangle"})`,
  );

  protected readonly valueText = computed(() => {
    const { x, y, width, height } = this.rounded();
    return this.cropShape() === "circle"
      ? `Position X ${x}px, Y ${y}px. Diameter ${width}px.`
      : `Position X ${x}px, Y ${y}px. Size ${width}px by ${height}px.`;
  });

  /**
   * How far the box can travel, not how big it is.
   *
   * Before the viewport has been measured there is nothing to subtract from, so
   * the machine falls back to the box's own position — which is zero — rather
   * than to a negative number.
   */
  protected readonly valueMax = computed(() => {
    const viewport = this.viewportRect();
    const crop = this.crop();
    return isVisibleRect(viewport)
      ? Math.max(0, Math.round(viewport.width - crop.width))
      : Math.max(this.rounded().x, 0);
  });

  protected readonly rootStyle = computed(() => {
    const crop = this.crop();
    return (
      `--crop-width: ${toPx(crop.width)}; --crop-height: ${toPx(crop.height)}; ` +
      `--crop-x: ${toPx(crop.x)}; --crop-y: ${toPx(crop.y)}; ` +
      `--image-zoom: ${this.resolvedZoom()}; --image-rotation: 0; ` +
      `--image-offset-x: ${toPx(this.offset().x)}; --image-offset-y: ${toPx(this.offset().y)};`
    );
  });

  /** The picture's width over its height, once it has loaded. */
  private readonly imageRatio = computed(() => {
    const size = this.naturalSize();
    return isVisibleRect(size) ? size.width / size.height : undefined;
  });

  protected readonly viewportStyle = computed(() => {
    const ratio = this.imageRatio();
    return (
      "position: relative; overflow: hidden; touch-action: none; user-select: none;" +
      (ratio === undefined ? "" : ` ${IMAGE_CROPPER_RATIO}: ${ratio};`)
    );
  });

  protected readonly imageStyle = computed(() => {
    const { x, y } = this.offset();
    return (
      "pointer-events: none; user-select: none; " +
      `transform: translate(${toPx(x)}, ${toPx(y)}) rotate(0deg) scale(${this.resolvedZoom()}, ${this.resolvedZoom()}); ` +
      "will-change: transform;"
    );
  });

  protected readonly selectionStyle = computed(
    () =>
      "position: absolute; top: var(--crop-y); left: var(--crop-x); " +
      "width: var(--crop-width); height: var(--crop-height); touch-action: none;" +
      (this.measured() ? "" : " visibility: hidden;"),
  );

  protected gridStyle(axis: "horizontal" | "vertical"): string {
    return (
      "position: absolute; " +
      `inset: ${axis === "horizontal" ? "33.33% 0px" : "0px 33.33%"}; ` +
      "pointer-events: none;" +
      (this.measured() ? "" : " visibility: hidden;")
    );
  }

  protected handleClass(position: HandlePosition): string {
    return `image-cropper__handle image-cropper__handle--${position}`;
  }

  protected handleStyle(position: HandlePosition): string {
    return HANDLE_STYLES[position];
  }

  private resize: ResizeObserver | null = null;
  private observed: Element | null = null;
  private destroyed = false;
  private areaTracker: ImageCropperAreaTracker | null = null;

  constructor() {
    super();

    /**
     * Re-fit whenever anything the crop is derived from changes.
     *
     * `afterRenderEffect`, because all of it reads a laid-out viewport. The
     * measurement writes signals, which schedules another pass; the guards in
     * `measureViewport` are what stop it from running for ever.
     */
    afterRenderEffect(() => {
      this.aspectRatio();
      this.cropShape();
      this.fixedCropArea();
      this.initialCrop();
      untracked(() => this.measureViewport());
    });

    // A zoom the page set: zag's SET_ZOOM from the prop, which keeps the crop's
    // centre still as any zoom keeps its point. One the cropper set itself has
    // already moved the picture, and this finds nothing to do.
    effect(() => {
      const zoom = this.resolvedZoom();
      untracked(() => this.followZoom(zoom));
    });

    // Added by hand rather than bound in the template, so they are not passive:
    // the wheel and a two-finger touch are the cropper's, not the page's.
    const destroyRef = inject(DestroyRef);
    // And the area, reported by core's rules, as the other three report it.
    // The state here is current as soon as it is set, so the default wait, a
    // new task, is enough.
    afterNextRender(() => {
      if (this.destroyed) return;
      const tracker = trackImageCropperArea(this.host.nativeElement, {
        read: () => this.area(),
        report: (area) =>
          this.areaChange.emit({
            area,
            getCroppedImage: (options) => this.getCroppedImage(options),
          }),
      });
      this.areaTracker = tracker;
      destroyRef.onDestroy(() => tracker.stop());
    });
    afterNextRender(() => {
      const viewport = this.viewportEl();
      if (!viewport) return;
      const active = { passive: false };
      viewport.addEventListener("wheel", this.onWheel, active);
      viewport.addEventListener("touchstart", this.onTouchStart, active);
      viewport.addEventListener("touchmove", this.onTouchMove, active);
      viewport.addEventListener("touchend", this.onTouchEnd);
      destroyRef.onDestroy(() => {
        viewport.removeEventListener("wheel", this.onWheel);
        viewport.removeEventListener("touchstart", this.onTouchStart);
        viewport.removeEventListener("touchmove", this.onTouchMove);
        viewport.removeEventListener("touchend", this.onTouchEnd);
      });
    });

    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.resize?.disconnect();
      this.endGesture?.();
    });
  }

  private viewportEl(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-part="viewport"]');
  }

  /**
   * `reset` lays the crop out afresh, as a newly loaded picture does in zag.
   * Otherwise a viewport that changed size takes the crop with it.
   */
  private measureViewport(reset = false): void {
    const el = this.viewportEl();
    if (!el) return;

    if (typeof ResizeObserver !== "undefined" && this.observed !== el) {
      this.resize?.disconnect();
      this.observed = el;
      // The crop is a pixel rectangle inside the viewport, so a viewport that
      // changes width invalidates it — a window resize as much as a new image.
      this.resize = new ResizeObserver(() => this.measureViewport());
      this.resize.observe(el);
    }

    // zag measures only at rest: a drag or a pan takes a resize when it ends.
    if (!reset && this.endGesture) return;

    const box = el.getBoundingClientRect();
    const next: ViewportRect = {
      width: box.width,
      height: box.height,
      left: box.left,
      top: box.top,
    };
    if (!isVisibleRect(next)) return;

    const previous = this.viewportRect();
    const sameViewport = isSameSize(previous, next);
    if (!sameViewport || reset) this.viewportRect.set(next);

    const crop = this.crop();
    if (reset || !isVisibleRect(crop)) {
      this.setCrop(
        computeInitialCrop({
          viewportRect: next,
          aspectRatio: this.aspectRatio(),
          cropShape: this.cropShape(),
          fixedCropArea: this.fixedCropArea(),
          initialCrop: this.initialCrop(),
          minSize: MIN_SIZE,
          maxSize: MAX_SIZE,
        }),
      );
      return;
    }

    // zag's VIEWPORT_RESIZE: the crop scales with the box and stays inside it.
    if (!sameViewport && isVisibleRect(previous)) {
      this.setCrop(
        computeViewportResize({
          crop,
          previous,
          next,
          aspectRatio: this.aspectRatio(),
          cropShape: this.cropShape(),
          minSize: MIN_SIZE,
          maxSize: MAX_SIZE,
        }),
      );
      return;
    }

    // A ratio the box no longer matches — the caller changed `aspectRatio` or
    // `cropShape` after the fact — re-fits it about its own centre rather than
    // resetting it to the middle of the viewport.
    const adjusted = adjustCropAspectRatio({
      crop,
      viewportRect: next,
      aspectRatio: this.aspectRatio(),
      cropShape: this.cropShape(),
      minSize: MIN_SIZE,
      maxSize: MAX_SIZE,
    });
    if (adjusted !== crop) this.setCrop(adjusted);
  }

  private setCrop(crop: CropRect): void {
    const previous = this.crop();
    if (
      previous.x === crop.x &&
      previous.y === crop.y &&
      previous.width === crop.width &&
      previous.height === crop.height
    ) {
      return;
    }
    this.crop.set(crop);
    this.cropChange.emit(crop);
    this.areaTracker?.cropMoved();
    flushNow(this.appRef);
  }

  /** Move the picture, if that moves it. */
  private setOffset(offset: Point): void {
    const previous = this.offset();
    if (previous.x === offset.x && previous.y === offset.y) return;
    this.offset.set(offset);
    flushNow(this.appRef);
  }

  /** zag's `clampOffset`, for this cropper as it stands. */
  private clampedOffset(offset: Point): Point {
    return clampOffset({
      zoom: this.resolvedZoom(),
      rotation: 0,
      viewportSize: this.viewportRect(),
      offset,
      fixedCropArea: this.fixedCropArea(),
      crop: this.crop(),
    });
  }

  protected onImageLoad(event: Event): void {
    const image = event.currentTarget as HTMLImageElement;
    if (!image.complete) return;
    const size = { width: image.naturalWidth, height: image.naturalHeight };
    if (!isVisibleRect(size)) return;
    this.naturalSize.set(size);
    // A new picture starts centred, as a new machine does in the other three.
    this.offset.set(ZERO_POINT);
    // The viewport takes the new picture's shape in this render, and only then
    // is it measured: a loaded image is the machine's cue to lay the default
    // crop out against it.
    flushNow(this.appRef);
    this.measureViewport(true);
    flushNow(this.appRef);
  }

  private origin: { pointer: { x: number; y: number }; crop: CropRect } | null = null;
  private handle: HandlePosition | null = null;

  /** Ends the drag or pan under way, as zag's `POINTER_UP` does; `null` at rest. */
  private endGesture: (() => void) | null = null;

  /** zag ignores a second finger, and every finger while a pinch is on. */
  private ignoresTouch(event: PointerEvent): boolean {
    if (event.pointerType !== "touch") return false;
    return event.isPrimary === false || this.pinchDistance() !== null;
  }

  protected onSelectionPointerDown(event: PointerEvent): void {
    if (this.fixedCropArea()) {
      event.preventDefault();
      return;
    }
    this.startDrag(event, null);
  }

  protected onHandlePointerDown(event: PointerEvent, position: HandlePosition): void {
    if (this.fixedCropArea()) {
      event.preventDefault();
      return;
    }
    // The handle sits on the selection's edge, so its own pointerdown would also
    // start a move. Stopping here is what makes a corner resize rather than drag.
    event.stopPropagation();
    this.startDrag(event, position);
  }

  /**
   * Panning the picture: zag's `PAN_POINTER_DOWN`.
   *
   * From anywhere in the viewport but the crop box and its handles, or under a
   * fixed crop from the crop box too. The offset follows the pointer, clamped
   * as `clampOffset` says, so at zoom 1 nothing moves unless the crop is fixed.
   */
  protected onViewportPointerDown(event: PointerEvent): void {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (this.ignoresTouch(event)) return;
    const target = event.target as HTMLElement | null;
    if (!target || !this.host.nativeElement.contains(target)) return;
    if (!this.fixedCropArea() && target.closest('[data-part="selection"]')) return;
    if (target.closest('[data-part="handle"]')) return;
    if (this.endGesture) return;
    if (!isVisibleRect(this.naturalSize()) || !isVisibleRect(this.viewportRect())) return;

    const pointer = { x: event.clientX, y: event.clientY };
    const start = this.offset();
    this.panning.set(true);
    this.follow(
      (moved) => {
        const delta = subtractPoints({ x: moved.clientX, y: moved.clientY }, pointer);
        this.setOffset(this.clampedOffset(addPoints(start, delta)));
      },
      () => this.panning.set(false),
    );
  }

  private startDrag(event: PointerEvent, handle: HandlePosition | null): void {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (this.ignoresTouch(event)) return;
    if (this.endGesture || !isVisibleRect(this.viewportRect())) return;
    this.origin = { pointer: { x: event.clientX, y: event.clientY }, crop: this.crop() };
    this.handle = handle;
    this.dragging.set(true);
    this.follow(
      (moved) => this.onDragMove(moved),
      () => {
        this.origin = null;
        this.handle = null;
        this.dragging.set(false);
      },
    );
  }

  /**
   * Follow a drag or a pan until the pointer is let go.
   *
   * On the document: a crop box is dragged to the edge of its viewport
   * constantly, and a listener on the box alone would drop the gesture the
   * moment the pointer left it.
   */
  private follow(move: (event: PointerEvent) => void, end: () => void): void {
    const document = this.host.nativeElement.ownerDocument;
    const stop = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
      this.endGesture = null;
      end();
      flushNow(this.appRef);
      // A resize while the pointer was down is the viewport's to take now.
      if (!this.destroyed) this.measureViewport();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
    this.endGesture = stop;
    flushNow(this.appRef);
  }

  private onDragMove(event: PointerEvent): void {
    const origin = this.origin;
    if (!origin) return;
    const delta = {
      x: event.clientX - origin.pointer.x,
      y: event.clientY - origin.pointer.y,
    };
    const viewportRect = this.viewportRect();
    const handle = this.handle;
    this.setCrop(
      handle
        ? computeResizeCrop({
            cropStart: origin.crop,
            handlePosition: handle,
            delta,
            viewportRect,
            minSize: MIN_SIZE,
            maxSize: MAX_SIZE,
            aspectRatio: this.cropShape() === "circle" ? 1 : this.aspectRatio(),
          })
        : computeMoveCrop(origin.crop, delta, viewportRect),
    );
  }

  /**
   * The wheel zooms about the pointer, a step a notch, in or out by the sign of
   * `deltaY`. zag takes it only at rest, and then always from the page, so the
   * page does not scroll under a cropper even at the zoom's limit.
   */
  private readonly onWheel = (event: WheelEvent): void => {
    if (this.endGesture) return;
    event.preventDefault();
    if (!isVisibleRect(this.viewportRect())) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.zoomTo({
      trigger: "wheel",
      delta: event.deltaY,
      point: { x: event.clientX - box.left, y: event.clientY - box.top },
    });
  };

  /** Two fingers down: a pinch starts, and ends whatever drag or pan one finger began. */
  private readonly onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length < 2) return;
    event.preventDefault();
    const [first, second] = touchPoints(event.touches);
    this.endGesture?.();
    const { left, top } = this.viewportRect();
    this.pinchMidpoint = getMidpoint(first!, second!, { x: left, y: top });
    this.pinchDistance.set(getTouchDistance(first!, second!));
    flushNow(this.appRef);
  };

  /**
   * A pinch zooms by how far the fingers spread, about their midpoint, and pans
   * by how far the midpoint moved. A change of a pixel or less in their
   * distance is a pan alone.
   */
  private readonly onTouchMove = (event: TouchEvent): void => {
    if (event.touches.length < 2) return;
    event.preventDefault();
    const [first, second] = touchPoints(event.touches);
    const { left, top } = this.viewportRect();
    const distance = getTouchDistance(first!, second!);
    const midpoint = getMidpoint(first!, second!, { x: left, y: top });
    const lastDistance = this.pinchDistance();
    const lastMidpoint = this.pinchMidpoint;
    if (
      lastDistance !== null &&
      lastDistance > 0 &&
      lastMidpoint !== null &&
      !this.endGesture &&
      isVisibleRect(this.viewportRect())
    ) {
      const delta = lastDistance - distance;
      this.zoomTo({
        trigger: "touch",
        delta,
        scale: Math.abs(delta) > 1 ? distance / lastDistance : 1,
        point: midpoint,
        panDelta: subtractPoints(midpoint, lastMidpoint),
      });
    }
    this.pinchDistance.set(distance);
    this.pinchMidpoint = midpoint;
  };

  private readonly onTouchEnd = (event: TouchEvent): void => {
    if (event.touches.length >= 2) return;
    this.pinchDistance.set(null);
    this.pinchMidpoint = null;
    flushNow(this.appRef);
  };

  protected onSelectionKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;

    const { key, shiftKey, ctrlKey, metaKey, altKey } = event;
    const zoomIn = key === "+" || key === "=";
    if (zoomIn || key === "-" || key === "_") {
      event.preventDefault();
      // About the crop's centre, a step a press.
      if (!this.endGesture && isVisibleRect(this.viewportRect())) {
        this.zoomTo({ trigger: "keyboard", delta: zoomIn ? -1 : 1 });
      }
      return;
    }

    const arrows = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
    if (!arrows.includes(key)) return;
    // Under a fixed crop the arrows pan, and Alt (resize) means nothing.
    if (this.fixedCropArea() && altKey) return;
    event.preventDefault();

    const step = ctrlKey || metaKey ? NUDGE_STEP_CTRL : shiftKey ? NUDGE_STEP_SHIFT : NUDGE_STEP;
    const viewportRect = this.viewportRect();
    if (this.endGesture || !isVisibleRect(viewportRect)) return;

    if (this.fixedCropArea()) {
      this.setOffset(this.clampedOffset(addPoints(this.offset(), getKeyboardMoveDelta(key, step))));
    } else if (altKey) {
      // Alt resizes instead of moving, from the south or east edge — zag picks
      // the handle from the axis rather than from where the pointer last was —
      // and keeps the ratio, as a pointer resize does.
      const handle: HandlePosition = key === "ArrowUp" || key === "ArrowDown" ? "s" : "e";
      this.setCrop(
        computeKeyboardCrop(
          key,
          handle,
          step,
          this.crop(),
          viewportRect,
          MIN_SIZE,
          MAX_SIZE,
          resolveCropAspectRatio(this.cropShape(), this.aspectRatio()),
        ),
      );
    } else {
      this.setCrop(computeMoveCrop(this.crop(), getKeyboardMoveDelta(key, step), viewportRect));
    }
    flushNow(this.appRef);
  }

  /** Step the zoom, clamped into `minZoom`…`maxZoom`. */
  zoomBy(delta: number): void {
    this.setZoom(this.zoom() + delta);
  }

  /**
   * Go to a zoom, about the crop's centre. Rounded as the other three report it,
   * so forty steps out from 5 land on 1.
   */
  setZoom(value: number): void {
    this.zoomTo({ zoom: value });
  }

  /** The zoom the picture's offset was last worked out for. */
  private offsetZoom: number | undefined;

  /**
   * Move the picture for a zoom the page set, which the cropper has not yet.
   * Run in a change-detection pass, so it only writes.
   */
  private followZoom(zoom: number): void {
    const from = this.offsetZoom;
    this.offsetZoom = zoom;
    if (from === undefined || from === zoom) return;
    const next = computeZoom(this.zoomOptions({ zoom }, from));
    if (next) this.offset.set(next.offset);
    this.areaTracker?.changed();
  }

  /** The image element's box inside the viewport, from its offsets, as zag's `getImageRect` reads it. */
  private imageRect(): Rect | null {
    const viewport = this.viewportEl();
    const image = viewport?.querySelector<HTMLImageElement>('[data-part="image"]');
    if (!viewport || !image) return null;
    let x = 0;
    let y = 0;
    let current: Element | null = image;
    while (current instanceof HTMLElement && current !== viewport) {
      x += current.offsetLeft;
      y += current.offsetTop;
      current = current.offsetParent;
    }
    if (current !== viewport) return null;
    return { x, y, width: image.offsetWidth, height: image.offsetHeight };
  }

  /** zag's `getCropExportParams`, for this cropper as it stands. */
  private exportParams(): CropExportParams {
    const viewportRect = this.viewportRect();
    const naturalSize = this.naturalSize();
    const measured = this.imageRect();
    const imageRect =
      measured && isVisibleRect(measured)
        ? measured
        : {
            x: 0,
            y: 0,
            width: viewportRect.width || naturalSize.width || 1,
            height: viewportRect.height || naturalSize.height || 1,
          };
    return {
      crop: this.crop(),
      zoom: this.resolvedZoom(),
      offset: this.offset(),
      rotation: 0,
      flip: { horizontal: false, vertical: false },
      imageRect,
      naturalSize,
    };
  }

  /** zag's `getCropData()`, once there is a picture and a crop on it. */
  private area(): ImageCropperArea | null {
    if (!isVisibleRect(this.naturalSize()) || !isVisibleRect(this.crop())) return null;
    return computeCropArea(this.exportParams());
  }

  /**
   * Draw the part of the picture inside the crop box, as zag's
   * `getCroppedImage()` does: at the area's own size, or scaled down into
   * `maxSize`. Resolves to `null` before the picture has loaded, or when the
   * browser will not draw it (a picture from another origin without CORS).
   */
  async getCroppedImage(options: CroppedImageOptions = {}): Promise<Blob | string | null> {
    const { type = "image/png", quality = 1, output = "blob" } = options;
    if (!isVisibleRect(this.naturalSize())) return null;
    const image = this.viewportEl()?.querySelector<HTMLImageElement>('[data-part="image"]');
    if (!image?.complete) return null;
    const params = this.exportParams();
    const size = getCropOutputSize(params, options.maxSize);
    try {
      const canvas = image.ownerDocument.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      if (canvas.width !== size.width || canvas.height !== size.height) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      applyCropExportTransform(ctx, params, size);
      ctx.drawImage(image, 0, 0);
      if (output === "dataUrl") {
        const url = canvas.toDataURL(type, quality);
        return url === "data:," ? null : url;
      }
      return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    } catch {
      return null;
    }
  }

  private zoomOptions(request: ZoomRequest, zoom: number) {
    return {
      request,
      zoom,
      offset: this.offset(),
      crop: this.crop(),
      rotation: 0,
      viewportRect: this.viewportRect(),
      fixedCropArea: this.fixedCropArea(),
      minZoom: this.minZoom() ?? DEFAULT_MIN_ZOOM,
      maxZoom: this.maxZoom() ?? DEFAULT_MAX_ZOOM,
      zoomStep: ZOOM_STEP,
      zoomSensitivity: ZOOM_SENSITIVITY,
    };
  }

  /**
   * Every zoom the cropper makes itself: zag's `updateZoom`, with the zoom kept
   * rounded (core's `roundZoom`) and a repeat reporting nothing.
   */
  private zoomTo(request: ZoomRequest): void {
    this.followZoom(this.resolvedZoom());
    const current = this.resolvedZoom();
    const next = computeZoom(this.zoomOptions(request, current));
    if (!next) return;
    const zoom = roundZoom(next.zoom);
    if (zoom === current && !request.panDelta) return;
    this.offsetZoom = zoom;
    const { x, y } = this.offset();
    const moved = x !== next.offset.x || y !== next.offset.y;
    if (moved) this.offset.set(next.offset);
    const zoomed = zoom !== this.zoom();
    if (zoomed) {
      this.zoom.set(zoom);
      this.zoomChange.emit(zoom);
    }
    if (moved || zoomed) flushNow(this.appRef);
  }
}
