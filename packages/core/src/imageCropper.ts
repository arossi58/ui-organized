// What the ImageCropper's four libraries share outside its stylesheet: the
// viewport taking its picture's shape, the zoom it reports, and when it reports
// its area (imageCropperArea.ts).
//
// The viewport has the picture's aspect ratio, so the picture is shown whole
// (#310). zag's machine assumes the image exactly fills the viewport at zoom 1:
// its pan and zoom bounds, the crop's bounds and the export to natural pixels
// are all read off the viewport's box. The stylesheet sizes the viewport from
// `--image-cropper-ratio`, and this writes it.
//
// When it writes it is the whole difficulty. zag measures the viewport inside
// the image's own `load` handler, and when the viewport later changes shape it
// rescales the crop by each axis separately and then re-fits the ratio to the
// smaller one, which is how a crop shrank for good after the window narrowed
// and widened again (#316). So the ratio has to be on the viewport *before*
// that handler runs, and a framework's next render comes after it. A capture
// listener on an ancestor runs before every listener on the image itself (React,
// Vue and Svelte all attach theirs to the image), so this listens on the root
// and writes the property straight onto the viewport, in the same event.
//
// The frameworks leave the property alone: React and Vue patch the style
// properties they manage one by one, and zag's Svelte adapter applies its
// styles the same way, so a property none of them wrote survives every render.
//
// A new picture gets a new machine in those three: each keys its root on
// `src`. The viewport changes shape with the picture, and zag lays an
// `initialCrop` out without recording the viewport it measured, so a kept
// machine rescales that crop from the old picture's box, one axis at a time
// (120 by 90 came out 40 by 90). A new machine lays it out once, against the
// box the new picture keeps, as Angular does on every load. The wrappers start
// it at the zoom the last one ended at, as a kept machine would have been; the
// pan starts again, centred. A focused crop box goes with the old machine, so
// focus falls back to the page.
//
// DOM-touching, like focusModality and formReset, so it lives behind its own
// "./image-cropper" entry and never reaches the recipes in "./index".

export {
  IMAGE_CROPPER_WHEEL_REST_MS,
  readImageCropperArea,
  trackImageCropperArea,
  type ImageCropperArea,
  type ImageCropperAreaApi,
  type ImageCropperAreaRoot,
  type ImageCropperAreaSource,
  type ImageCropperAreaTracker,
} from "./imageCropperArea.js";

/** The custom property the stylesheet sizes the viewport from: the picture's width over its height. */
export const IMAGE_CROPPER_RATIO = "--image-cropper-ratio";

const IMAGE = '[data-scope="image-cropper"][data-part="image"]';
const VIEWPORT = '[data-scope="image-cropper"][data-part="viewport"]';

// Core compiles without the DOM lib, so the shapes used here are structural.
interface CropperViewport {
  readonly style: { setProperty(name: string, value: string): void };
}

interface CropperImage {
  readonly complete: boolean;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  matches(selector: string): boolean;
  closest(selector: string): unknown;
}

type LoadListener = (event: { readonly target: unknown }) => void;

/** The cropper's root, or any element that holds its image. */
export interface ImageCropperFitRoot {
  addEventListener(type: "load", listener: LoadListener, capture: boolean): void;
  removeEventListener(type: "load", listener: LoadListener, capture: boolean): void;
  querySelector(selector: string): unknown;
}

const isCropperImage = (value: unknown): value is CropperImage =>
  !!value &&
  typeof (value as CropperImage).matches === "function" &&
  (value as CropperImage).matches(IMAGE);

/** Write the picture's ratio onto its viewport, if the picture has loaded. */
function fit(image: CropperImage): void {
  const { naturalWidth: width, naturalHeight: height } = image;
  if (!(width > 0 && height > 0)) return;
  const viewport = image.closest(VIEWPORT) as CropperViewport | null;
  viewport?.style.setProperty(IMAGE_CROPPER_RATIO, String(width / height));
}

/**
 * Keep the viewport in the picture's shape: on every load, before the machine
 * measures, and at once if the picture has already loaded (a cached image, or a
 * page hydrated after its images arrived). Returns the cleanup.
 *
 * Nothing is undone when the picture changes. The old ratio stays until the new
 * picture loads, which is also when the browser stops showing the old one.
 */
export function trackImageCropperFit(root: ImageCropperFitRoot): () => void {
  const onLoad: LoadListener = ({ target }) => {
    if (isCropperImage(target)) fit(target);
  };
  root.addEventListener("load", onLoad, true);
  const image = root.querySelector(IMAGE);
  if (isCropperImage(image) && image.complete) fit(image);
  return () => root.removeEventListener("load", onLoad, true);
}

/**
 * The zoom as the libraries report it: to six decimal places.
 *
 * The machine steps its zoom by adding 0.1, so forty steps out from 5 land on
 * 1.0000000000000009, not 1 (#315), and a page that checks `zoom === 1` gets it
 * wrong. Six places rather than the step's one, because a pinch moves the zoom
 * by a fraction of a step, and a controlled zoom is fed back from what is
 * reported: rounded to a step, a slow pinch would never get anywhere.
 */
export function roundZoom(zoom: number): number {
  return Math.round(zoom * 1e6) / 1e6;
}

/**
 * The zoom changes the machine reports, as a page should see them: rounded,
 * and only when the rounded zoom changed.
 *
 * Rounding alone is not enough. After forty steps out the machine is at
 * 1.0000000000000009, reported as 1, and the forty-first step moves it to 1
 * exactly, which it reports again; a controlled zoom fed back does the same
 * at once, as the machine takes the rounded value. So each wrapper hands every
 * change to the function this returns, which gives back the zoom to report or
 * `undefined` for none. It has to see every change, reported or not, so the
 * wrappers pass it the machine's callback whether or not a page asked for it.
 *
 * `initial` is the zoom the machine starts at: `zoom ?? defaultZoom ?? 1`.
 */
export function createZoomRounder(initial: number): (zoom: number) => number | undefined {
  let last = roundZoom(initial);
  return (zoom) => {
    const next = roundZoom(zoom);
    if (next === last) return undefined;
    last = next;
    return next;
  };
}
