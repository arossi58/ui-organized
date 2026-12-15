import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { PRODUCT_CARD_CASES } from "../fixtures/blockProductCard.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** A product's link: its title, stretched over the card. */
const LINK = ".block-product-card__link";
/** Its add button, which sits above that link. */
const ADD = ".block-product-card__add";

const WITH_BUTTON = propsOf(PRODUCT_CARD_CASES, "add button");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("ProductCard", PRODUCT_CARD_CASES),
  // rtl changes no markup but the stars' `dir`: start and end are logical.
  ...staticScenarios("ProductCard", [
    { name: "rtl: add button", props: WITH_BUTTON },
    { name: "rtl: layout/row", props: propsOf(PRODUCT_CARD_CASES, "layout/row") },
    { name: "rtl: actions", props: propsOf(PRODUCT_CARD_CASES, "actions") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    /** The card has no state of its own: focus on its link, then its button, is all that moves. */
    component: "ProductCard",
    name: "link focused",
    props: WITH_BUTTON,
    steps: [
      { do: "focus", target: LINK },
      { do: "awaitFocus", target: LINK },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductCard",
    name: "add button focused",
    props: WITH_BUTTON,
    steps: [
      { do: "focus", target: ADD },
      { do: "awaitFocus", target: ADD },
    ],
    regions: ["#mount"],
  },
  {
    /** A click on the add button reports the product and changes nothing in the card. */
    component: "ProductCard",
    name: "add button clicked",
    props: WITH_BUTTON,
    steps: [
      { do: "click", target: ADD },
      { do: "awaitFocus", target: ADD },
    ],
    regions: ["#mount"],
  },
  {
    /** A pending button is busy, not disabled: it still takes focus. */
    component: "ProductCard",
    name: "pending add button focused",
    props: propsOf(PRODUCT_CARD_CASES, "adding"),
    steps: [
      { do: "focus", target: ADD },
      { do: "awaitFocus", target: ADD },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
