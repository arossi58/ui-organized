import {
  CLICKED,
  part,
  staticScenarios,
  type BrowserScenario,
  type FormScenario,
  type Step,
} from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { PRODUCT_HEADER_CASES } from "../fixtures/blockProductHeader.js";

/**
 * ProductHeader in the browser: its cases as rendered, and the state it keeps
 * without a caller: which picture shows, what is chosen, and how many.
 *
 * ── The gallery cases wait ──────────────────────────────────────────────────
 *
 * Two or more pictures are the library Carousel, whose `data-inview` is
 * measured after the mount (see Carousel.ts). Those cases wait for a slide to
 * report itself in view before they are compared; one picture, or none, has
 * nothing to wait for.
 *
 * ── The thumbnails ──────────────────────────────────────────────────────────
 *
 * The block draws its own thumbnails, since the Carousel has none, and holds
 * the page between the two: a thumbnail sets the Carousel's `page`, and the
 * Carousel's own buttons report back through its page change, which moves
 * `aria-current`. Both directions are scenarios, because a port that wired one
 * would pass the other.
 *
 * ── The options ─────────────────────────────────────────────────────────────
 *
 * A `button` option is the library SegmentedControl and a `select` option the
 * library Select, each with scenarios of its own. A `swatch` option is the
 * block's: native radios under one `name`. A native radio's `checked` is a
 * property, which the captured markup does not show, so the swatch scenarios
 * wait on `:checked` and are compared on the chosen label beside the group's
 * name, which the block writes from the same state.
 */
const CAROUSEL = ".block-product-header__carousel";
const slideInView = (n: number) =>
  `${CAROUSEL} ${part("carousel", "item")}[data-index="${n}"][data-inview]`;
const thumb = (n: number) =>
  `.block-product-header__thumb:nth-child(${n + 1}) .block-product-header__thumb-button`;
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const swatch = (value: string) => `.block-product-header__swatch-input[value="${value}"]`;
const INPUT = `.block-product-header__quantity ${part("number-input", "input")}`;
const INCREMENT = `.block-product-header__quantity ${part("number-input", "increment-trigger")}`;
const DECREMENT = `.block-product-header__quantity ${part("number-input", "decrement-trigger")}`;

/** The gallery's first slide has reported itself in view. */
const settled: Step[] = [{ do: "wait", target: slideInView(0) }];

const hasCarousel = (props: Record<string, unknown>) =>
  Array.isArray(props.images) && props.images.length > 1;

const DEFAULT = propsOf(PRODUCT_HEADER_CASES, "default");
const KINDS = propsOf(PRODUCT_HEADER_CASES, "option kinds, defaultSelection");
const MAXED = propsOf(PRODUCT_HEADER_CASES, "defaultQuantity, maxQuantity");

const compared: BrowserScenario[] = [
  ...staticScenarios("ProductHeader", PRODUCT_HEADER_CASES).map((scenario) =>
    hasCarousel(scenario.props ?? {}) ? { ...scenario, steps: settled } : scenario,
  ),
  {
    component: "ProductHeader",
    name: "thumbnail pressed: its picture shows",
    props: DEFAULT,
    steps: [
      ...settled,
      { do: "click", target: thumb(2) },
      { do: "wait", target: `${thumb(2)}[aria-current="true"]` },
      { do: "wait", target: slideInView(2) },
      { do: "awaitFocus", target: thumb(2) },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    // The other direction: the Carousel's own button moves the thumbnail.
    name: "carousel's next button: the thumbnail follows",
    props: DEFAULT,
    steps: [
      ...settled,
      { do: "click", target: `${CAROUSEL} ${part("carousel", "next-trigger")}` },
      { do: "wait", target: slideInView(1) },
      { do: "wait", target: `${thumb(1)}[aria-current="true"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    name: "size chosen",
    props: KINDS,
    steps: [
      { do: "click", target: segment("l") },
      { do: "wait", target: `${segment("l")}${CLICKED}` },
      { do: "awaitFocus", target: part("segment-group", "item") },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    name: "swatch chosen: its label shows beside the group's",
    props: KINDS,
    steps: [
      { do: "click", target: `.block-product-header__swatch:has(${swatch("slate")})` },
      { do: "wait", target: `${swatch("slate")}:checked` },
      { do: "awaitFocus", target: swatch("slate") },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    // The radios are one native group: an arrow key moves the choice and the
    // focus together. Moss is first of those that can be chosen, so focus
    // starts from the chosen Clay and the key goes on to Slate.
    name: "swatches: an arrow key moves the choice",
    props: KINDS,
    steps: [
      { do: "focus", target: swatch("clay") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${swatch("slate")}:checked` },
      { do: "awaitFocus", target: swatch("slate") },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    name: "quantity stepped up",
    props: DEFAULT,
    steps: [
      ...settled,
      { do: "click", target: INCREMENT },
      { do: "wait", target: `${INPUT}[aria-valuenow="2"]` },
      { do: "awaitFocus", target: INPUT },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductHeader",
    // From the most there is, down one: the increment button is enabled again.
    name: "quantity stepped down from maxQuantity",
    props: MAXED,
    steps: [
      { do: "wait", target: `${INCREMENT}[data-disabled]` },
      { do: "click", target: DECREMENT },
      { do: "wait", target: `${INPUT}[aria-valuenow="2"]` },
      { do: "wait", target: `${INCREMENT}:not([data-disabled])` },
      { do: "awaitFocus", target: INPUT },
    ],
    regions: ["#mount"],
  },
  // Right to left: the columns and the buy box's row turn round, and the
  // gallery's arrows with them.
  ...staticScenarios("ProductHeader", [
    { name: "rtl: default", props: DEFAULT },
    {
      name: "rtl: compareAt, price note, mediaPosition/end",
      props: propsOf(PRODUCT_HEADER_CASES, "compareAt, price note, mediaPosition/end"),
    },
  ]).map((scenario) => ({ ...scenario, steps: settled, dir: "rtl" as const })),
  {
    component: "ProductHeader",
    // The same key, which under rtl is the way back: from Clay to Moss.
    name: "rtl: swatches, ArrowRight moves the choice back",
    props: KINDS,
    dir: "rtl",
    steps: [
      { do: "focus", target: swatch("clay") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${swatch("moss")}:checked` },
      { do: "awaitFocus", target: swatch("moss") },
    ],
    regions: ["#mount"],
  },
];

const scenarios: BrowserScenario[] = compared;

export default scenarios;

const PREV = `${CAROUSEL} ${part("carousel", "prev-trigger")}`;
const NEXT = `${CAROUSEL} ${part("carousel", "next-trigger")}`;
const TWO = { ...DEFAULT, images: (DEFAULT.images as unknown[]).slice(0, 2) };

/**
 * Where focus goes when one of the gallery's arrows runs out (#238). Next
 * disables itself on the last picture, and Previous on the first, while it has
 * focus; focus goes to the other arrow rather than to the page. Run in the
 * form wrapper for the forms spec's per-library check of where focus ends up
 * (`expect.focus`).
 */
export const forms: FormScenario[] = [
  {
    component: "ProductHeader",
    name: "Next to the last picture from the keyboard: focus on Previous",
    props: TWO,
    steps: [
      ...settled,
      { do: "focus", target: NEXT },
      { do: "awaitFocus", target: NEXT },
      { do: "press", key: "Enter" },
      { do: "wait", target: slideInView(1) },
      { do: "wait", target: `${NEXT}:disabled` },
    ],
    expect: { focus: "button[data-part=prev-trigger]" },
  },
  {
    component: "ProductHeader",
    name: "Previous to the first picture from the keyboard: focus on Next",
    props: TWO,
    steps: [
      ...settled,
      { do: "click", target: thumb(1) },
      { do: "wait", target: slideInView(1) },
      { do: "wait", target: `${PREV}:not(:disabled)` },
      { do: "focus", target: PREV },
      { do: "awaitFocus", target: PREV },
      { do: "press", key: "Enter" },
      { do: "wait", target: slideInView(0) },
      { do: "wait", target: `${PREV}:disabled` },
    ],
    expect: { focus: "button[data-part=next-trigger]" },
  },
];
