import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { GALLERY_CASES } from "../fixtures/blockGallery.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Gallery in the browser: its cases as rendered, and its lightbox, which is
 * only rendered once a picture is pressed.
 *
 * ── The carousel cases wait ─────────────────────────────────────────────────
 *
 * A carousel Gallery is the library Carousel, whose `data-inview` and page
 * count are measured after the mount (see Carousel.ts). Its cases wait for a
 * slide to report itself in view before they are compared; the grid and
 * masonry cases have nothing to wait for.
 *
 * ── The lightbox ────────────────────────────────────────────────────────────
 *
 * Each picture is a `.block-gallery__open` button. Pressing one opens a modal
 * Dialog (portalled to the body) holding a second Carousel, at the picture
 * pressed. The arrow keys move it from anywhere in the dialog, and closing it
 * puts focus on the button of the picture it closed on, which may not be the
 * one pressed: the scenarios below end on that button, so a port that let the
 * Dialog's own focus return stand would fail on where focus is.
 *
 * Steps wait on focus before every keypress (zag listens for Escape a frame
 * after opening; see Dialog.ts), and on the slide being in view after every
 * move, since a slide's `data-inview` is the observer's answer.
 */
const GRID = "lightbox, columns/2, aspectRatio/square";
const CAROUSEL = "variant/carousel, lightbox, aspectRatio/portrait";

const lightbox = ".block-gallery__lightbox";
/**
 * Picture `n`'s button, as plain CSS: `awaitFocus` matches it against the
 * focused element. A grid's pictures are its list's items, a carousel's are
 * its slides, and each is the only kind of child its parent has.
 */
const opener = (n: number) =>
  `#mount :is(.block-gallery__item, ${part("carousel", "item")}):nth-child(${n + 1}) .block-gallery__open`;
const viewer = (selector: string) => `${lightbox} ${selector}`;
const inView = (n: number) => viewer(`${part("carousel", "item")}[data-index="${n}"][data-inview]`);

/** A carousel Gallery's own slides have reported themselves in view. */
const settled: Step[] = [{ do: "wait", target: `#mount ${part("carousel", "item")}[data-inview]` }];

/** Press picture `n` and wait until the lightbox is open on it, with focus inside. */
const openAt = (n: number): Step[] => [
  { do: "click", target: opener(n) },
  { do: "wait", target: `${lightbox}[data-state="open"]` },
  { do: "wait", target: inView(n) },
  { do: "awaitFocus", target: lightbox },
  { do: "wait", target: '#mount[aria-hidden="true"]' },
];

const OPEN_REGIONS = [part("dialog", "backdrop"), part("dialog", "positioner"), "#mount"];

const isCarousel = (props: Record<string, unknown>) => props.variant === "carousel";

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Gallery", GALLERY_CASES).map((scenario) =>
    isCarousel(scenario.props ?? {}) ? { ...scenario, steps: settled } : scenario,
  ),
  {
    component: "Gallery",
    name: "lightbox: opened at the picture pressed",
    props: propsOf(GALLERY_CASES, GRID),
    steps: openAt(2),
    regions: OPEN_REGIONS,
  },
  {
    component: "Gallery",
    // ArrowRight moves the dialog's carousel on, from the focus the dialog
    // opened with rather than from its dots.
    name: "lightbox: ArrowRight shows the next picture",
    props: propsOf(GALLERY_CASES, GRID),
    steps: [
      ...openAt(2),
      { do: "press", key: "ArrowRight" },
      {
        do: "wait",
        target: viewer(`${part("carousel", "indicator")}[data-index="3"][data-current]`),
      },
      { do: "wait", target: inView(3) },
    ],
    regions: OPEN_REGIONS,
  },
  {
    component: "Gallery",
    name: "lightbox: End, then Escape, closes onto the last picture's button",
    props: propsOf(GALLERY_CASES, GRID),
    steps: [
      ...openAt(1),
      { do: "press", key: "End" },
      { do: "wait", target: inView(5) },
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: lightbox },
      { do: "awaitFocus", target: opener(5) },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * In a carousel Gallery the lightbox leaves the carousel on the picture it
     * closed on: its page, its dots, which slide is in view, and which button
     * is the one in the tab order (the rest are `tabindex="-1"`).
     */
    component: "Gallery",
    name: "carousel lightbox: closed two pictures on, the carousel follows",
    props: propsOf(GALLERY_CASES, CAROUSEL),
    steps: [
      ...settled,
      ...openAt(0),
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: inView(1) },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: inView(2) },
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: lightbox },
      { do: "wait", target: `#mount ${part("carousel", "item")}[data-index="2"][data-inview]` },
      { do: "awaitFocus", target: opener(2) },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Under rtl ArrowLeft is the next picture, in the lightbox as in the
     * carousel's own dots. A port that read the arrows by the key's name alone
     * would go back instead, and from picture 2 the difference shows.
     */
    component: "Gallery",
    name: "rtl lightbox: ArrowLeft shows the next picture, Escape closes onto it",
    dir: "rtl",
    props: propsOf(GALLERY_CASES, GRID),
    steps: [
      ...openAt(2),
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: inView(3) },
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: lightbox },
      { do: "awaitFocus", target: opener(3) },
    ],
    regions: ["#mount"],
  },
  {
    component: "Gallery",
    name: "rtl: masonry",
    dir: "rtl",
    props: propsOf(GALLERY_CASES, "variant/masonry, columns/4, align/start"),
    steps: [],
    regions: ["#mount"],
  },
];

export default scenarios;
