import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { TESTIMONIALS_CASES } from "../fixtures/blockInteractive.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * A grid and a featured quote are static. The other two variants are library
 * components whose state is measured, and each is compared under its own
 * scenario file's rules:
 *
 *  - **carousel**: Carousel.ts. `data-inview` and the page count come from
 *    the laid-out track, so nothing is compared until a slide reports itself
 *    in view, and a page change is waited on through both the indicator and
 *    the slide. Each slide is a group of `perSlide` quotes, so its page is
 *    the group's.
 *  - **marquee**: Marquee.ts. The copies are measured, so a marquee case waits
 *    for a third copy (its cards are narrower than the row together), and only
 *    end states are compared. The pause button is the Marquee's own, named by
 *    the block: "Pause testimonials" and "Play testimonials" unless the case
 *    says otherwise.
 */
const settled: Step[] = [{ do: "wait", target: `${part("carousel", "item")}[data-inview]` }];
const filled: Step[] = [{ do: "wait", target: `${part("marquee", "content")}[data-index="2"]` }];
const control = ".marquee__control";

const indicator = (index: number) => `${part("carousel", "indicator")}[data-index="${index}"]`;
const slide = (index: number) => `${part("carousel", "item")}[data-index="${index}"]`;

const CAROUSEL = propsOf(TESTIMONIALS_CASES, "variant/carousel, perSlide/2");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Testimonials", TESTIMONIALS_CASES).map((scenario) => {
    const variant = scenario.props?.variant;
    if (variant === "carousel") return { ...scenario, steps: settled };
    if (variant === "marquee") return { ...scenario, steps: filled };
    return scenario;
  }),
  {
    component: "Testimonials",
    name: "carousel: the next slide",
    props: CAROUSEL,
    steps: [
      ...settled,
      { do: "click", target: part("carousel", "next-trigger") },
      { do: "wait", target: `${indicator(1)}[data-current]` },
      { do: "wait", target: `${slide(1)}[data-inview]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Testimonials",
    // Back again: the first slide in view and the second out of it, and the
    // previous arrow disabled once more at the first page.
    name: "carousel: back with the previous arrow",
    props: CAROUSEL,
    steps: [
      ...settled,
      { do: "click", target: part("carousel", "next-trigger") },
      { do: "wait", target: `${indicator(1)}[data-current]` },
      { do: "wait", target: `${slide(1)}[data-inview]` },
      { do: "click", target: part("carousel", "prev-trigger") },
      { do: "wait", target: `${indicator(0)}[data-current]` },
      { do: "wait", target: `${slide(0)}[data-inview]` },
      { do: "wait", target: `${slide(1)}:not([data-inview])` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * Carousel.ts's rtl scenario, through the block: under rtl the indicators
     * run right to left, so ArrowLeft is the next page, and the slide has to
     * come into view, which is the track scrolling the right way.
     */
    component: "Testimonials",
    name: "rtl: ArrowLeft on the indicators moves to the next page",
    dir: "rtl",
    props: CAROUSEL,
    steps: [
      ...settled,
      { do: "click", target: indicator(0) },
      { do: "awaitFocus", target: indicator(0) },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${indicator(1)}[data-current]` },
      { do: "wait", target: `${slide(1)}[data-inview]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Testimonials",
    name: "marquee paused from its button",
    props: propsOf(TESTIMONIALS_CASES, "variant/marquee, tone/inverse"),
    steps: [
      ...filled,
      { do: "click", target: control },
      { do: "wait", target: `${control}[aria-label="Play testimonials"]` },
      { do: "wait", target: `${part("marquee", "root")}[data-paused]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "Testimonials",
    // The labels are the block's to pass on: held, the button offers the
    // case's own "Play reviews".
    name: "marquee paused from its button, own labels",
    props: propsOf(TESTIMONIALS_CASES, "variant/marquee, labels"),
    steps: [
      ...filled,
      { do: "click", target: control },
      { do: "wait", target: `${control}[aria-label="Play reviews"]` },
      { do: "wait", target: `${part("marquee", "root")}[data-paused]` },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
