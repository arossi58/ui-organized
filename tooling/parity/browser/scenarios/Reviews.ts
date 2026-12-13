import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { REVIEWS_CASES } from "../fixtures/blockReviews.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static: Reviews holds no state of its own. Its stars are a
 * read-only RatingGroup inside an `inert` wrapper, so nothing in the block can
 * be pressed, hovered into a preview or focused, and there is no step to
 * take. The one thing a browser adds is `inert` itself, which the scenario
 * below pins by name: it is outside the contract's `aria-*` and `data-*`, and
 * four libraries that all left it off would agree.
 *
 * The rtl scenarios are the split layout, whose summary has a side, and the
 * default, whose rating groups and avatars carry `dir`.
 */
const INERT_STARS = [
  { selector: ".block-reviews__stars", name: "inert", value: "" },
  { selector: ".block-reviews__stars", name: "aria-hidden", value: "true" },
];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Reviews", REVIEWS_CASES),
  {
    component: "Reviews",
    name: "the stars are inert",
    props: propsOf(REVIEWS_CASES, "default"),
    steps: [],
    regions: ["#mount"],
    attributes: INERT_STARS,
  },
  ...staticScenarios("Reviews", [
    { name: "rtl: default", props: propsOf(REVIEWS_CASES, "default") },
    {
      name: "rtl: layout/split, action, footer",
      props: propsOf(REVIEWS_CASES, "layout/split, action, footer"),
    },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
