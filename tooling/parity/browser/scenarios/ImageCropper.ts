import { SIZES } from "../../src/cases/spec.js";
import { part, type BrowserScenario, type Step } from "./scenario.js";

/**
 * A 3:2 picture, so the viewport it shapes comes out in whole pixels at every
 * size: 420 by 280 at `md`, the default, 300 by 200 at `sm`, 540 by 360 at `lg`.
 */
const src = "/media/photo.svg";

/** One the harness does not serve. */
const missing = "/photo.png";

/**
 * ── What the browser adds that a static render cannot ───────────────────────
 *
 * Everything numeric. The crop box is derived from the *laid-out* viewport —
 * 80% of it, centred, then fitted to the aspect ratio and the size bounds — and
 * it reaches assistive technology as `aria-valuenow`, `aria-valuemax` and an
 * `aria-valuetext` that reads the rectangle out in pixels. On a static render
 * the viewport has no width, so the rect is zero and `data-measured` is absent
 * in every library, which is a real agreement and a shallow one. These cases are
 * where the four libraries have to arrive at the *same rectangle*.
 *
 * That is a much sharper claim than it looks. The crop is not a formula but a
 * sequence of clamps in a particular order — viewport, then min/max size, then
 * aspect ratio, then the viewport again — and swapping the last two produces a
 * box a few pixels different, which `aria-valuetext` reads out loud. Angular has
 * no zag, so its arithmetic is a transcription of the machine's; these cases are
 * what hold it to the transcription being right.
 *
 * The picture has to load. The viewport takes its shape (#310), so until it
 * has loaded the viewport is out of the layout and nothing is measured; the
 * crop is laid out once, against the box the picture keeps. That also makes the
 * crop independent of when the picture decoded: whatever the order, the machine
 * measures a viewport that already has the picture's shape.
 *
 * The loading half of the contract — `aria-busy="true"`, the "preview loading"
 * description, no `data-ready`, no `data-measured` — is pinned by "never
 * loads", whose picture 404s in every library.
 */
const settled: Step[] = [
  { do: "wait", target: `${part("image-cropper", "selection")}[data-measured]` },
];

const laidOut = (name: string, props: Record<string, unknown>): BrowserScenario => ({
  component: "ImageCropper",
  name,
  props,
  steps: settled,
  regions: ["#mount"],
});

const scenarios: BrowserScenario[] = [
  laidOut("default", { src }),
  laidOut("with alt", { src, alt: "A photograph" }),
  laidOut("with label", { src, label: "Crop your photo" }),
  laidOut("label and helper", { src, label: "Avatar", helperText: "Square crop" }),
  // A circular crop is a square one the stylesheet rounds off, so the shape
  // reaches three places at once: the root recipe, `data-shape`, and the
  // `aria-label` and `aria-valuetext` that say "circle" and "Diameter".
  laidOut("crop shape/rectangle", { src, cropShape: "rectangle" }),
  laidOut("crop shape/circle", { src, cropShape: "circle" }),
  // 16:9 is wider than the 80% default box, so the ratio is met by shrinking the
  // height; 1:1 is narrower, so it is met by shrinking the width. Both branches
  // of `computeDefaultCropDimensions`, and they land on different rectangles.
  laidOut("aspect ratio", { src, aspectRatio: 16 / 9 }),
  laidOut("square aspect ratio", { src, aspectRatio: 1 }),
  // A crop the caller placed rather than one the machine centred.
  laidOut("initial crop", { src, initialCrop: { x: 10, y: 10, width: 80, height: 80 } }),
  // Smaller than the 40px floor on both axes: the box has to come back out at
  // the minimum rather than at what was asked for.
  laidOut("initial crop under the minimum", {
    src,
    initialCrop: { x: 0, y: 0, width: 10, height: 10 },
  }),
  laidOut("no grid", { src, showGrid: false }),
  // `fixedCropArea` disables the selection and every handle rather than removing
  // them, and changes how the default box is sized — it fills the viewport
  // instead of 80% of it.
  laidOut("fixed crop area", { src, fixedCropArea: true }),
  laidOut("fixed circle", { src, fixedCropArea: true, cropShape: "circle" }),
  laidOut("zoom", { src, zoom: 2 }),
  laidOut("default zoom", { src, defaultZoom: 1.5 }),
  laidOut("zoom bounds", { src, minZoom: 0.5, maxZoom: 6 }),
  ...SIZES.map((size) => laidOut(`size/${size}`, { src, size })),
  laidOut("extra class", { src, className: "custom" }),
  {
    component: "ImageCropper",
    // Nothing to wait for: the picture 404s, so nothing is ever measured, and
    // what the four render at the start is what they render for good.
    name: "never loads",
    props: { src: missing, label: "Crop your photo" },
    steps: [],
    regions: ["#mount"],
  },
  {
    component: "ImageCropper",
    // The component's whole point, and unreachable without a keypress: the box
    // moves by one pixel and says so through `aria-valuenow` and
    // `aria-valuetext`. A library whose nudge arithmetic drifts reports a
    // different number here rather than looking fine and feeling wrong.
    //
    // The click is what focuses the selection — pressed and released in one
    // place, so it starts and ends a drag of zero length and moves nothing.
    name: "nudged with the keyboard",
    props: { src },
    steps: [
      ...settled,
      { do: "click", target: part("image-cropper", "selection") },
      { do: "awaitFocus", target: part("image-cropper", "selection") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${part("image-cropper", "selection")}[aria-valuenow="43"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ImageCropper",
    // Shift multiplies the nudge by ten. Worth its own case because the step
    // ladder is three separate numbers in the machine, and a port that read the
    // wrong modifier passes the plain case.
    name: "nudged a long way",
    props: { src },
    steps: [
      ...settled,
      { do: "click", target: part("image-cropper", "selection") },
      { do: "awaitFocus", target: part("image-cropper", "selection") },
      { do: "press", key: "Shift+ArrowRight" },
      { do: "wait", target: `${part("image-cropper", "selection")}[aria-valuenow="52"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ImageCropper",
    // Alt resizes from the east edge, and a locked ratio holds: the square
    // gives a pixel a press on both axes, about its middle on the other one.
    // Angular's keyboard path ignored the ratio and left the box 221 by 224
    // (#314), which `aria-valuetext` reads out.
    name: "square aspect ratio, resized with the keyboard",
    props: { src, aspectRatio: 1 },
    steps: [
      ...settled,
      { do: "click", target: part("image-cropper", "selection") },
      { do: "awaitFocus", target: part("image-cropper", "selection") },
      { do: "press", key: "Alt+ArrowLeft" },
      { do: "press", key: "Alt+ArrowLeft" },
      { do: "press", key: "Alt+ArrowLeft" },
      {
        do: "wait",
        target: `${part("image-cropper", "selection")}[aria-valuetext="Position X 98px, Y 30px. Size 221px by 221px."]`,
      },
    ],
    regions: ["#mount"],
  },
  {
    component: "ImageCropper",
    // Under a fixed crop the arrows move the picture, not the box, so the box
    // reads as it did; the move itself is in parity.browser.spec.ts, which
    // reads the offset. Focused rather than clicked: a press on a fixed crop
    // pans, and the machine prevents the press's default.
    name: "fixed crop area, panned with the keyboard",
    props: { src, fixedCropArea: true },
    steps: [
      ...settled,
      { do: "focus", target: part("image-cropper", "selection") },
      { do: "press", key: "ArrowRight" },
      { do: "press", key: "Shift+ArrowLeft" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
