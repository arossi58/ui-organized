import {
  HIDDEN_SELECT_TEXT,
  openViaTrigger,
  part,
  staticScenarios,
  type BrowserScenario,
} from "./scenario.js";
import { PRODUCT_GRID_CASES } from "../fixtures/blockProductGrid.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** A product's link: its title, stretched over the card. */
const LINK = ".block-product-card__link";
const ADD = ".block-product-card__add";
const option = (value: string) => `${part("select", "item")}[data-value="${value}"]`;

const FULL = propsOf(PRODUCT_GRID_CASES, "countLabel, toolbar, sort");
const SORTED = propsOf(PRODUCT_GRID_CASES, "sort");

const compared: BrowserScenario[] = [
  ...staticScenarios("ProductGrid", PRODUCT_GRID_CASES),
  // rtl changes no markup but the stars' and the Select's `dir`: start and end are logical.
  ...staticScenarios("ProductGrid", [
    { name: "rtl: countLabel, toolbar, sort", props: FULL },
    { name: "rtl: variant/list", props: propsOf(PRODUCT_GRID_CASES, "variant/list") },
    { name: "rtl: product actions", props: propsOf(PRODUCT_GRID_CASES, "product actions") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "ProductGrid",
    name: "sort open",
    props: SORTED,
    steps: openViaTrigger("select"),
    regions: [part("select", "positioner"), "#mount"],
  },
  {
    component: "ProductGrid",
    name: "sort: keyboard highlight",
    props: SORTED,
    // As Select's scenario: focus and the result are both waited on.
    steps: [
      ...openViaTrigger("select"),
      { do: "awaitFocus", target: part("select", "content") },
      { do: "press", key: "ArrowDown" },
      { do: "wait", target: `${part("select", "item")}[data-highlighted]` },
    ],
    regions: [part("select", "positioner")],
  },
  {
    /** Uncontrolled: choosing an order closes the list and the trigger shows it. The products stay as given. */
    component: "ProductGrid",
    name: "sort: order chosen",
    props: SORTED,
    steps: [
      ...openViaTrigger("select"),
      { do: "click", target: option("rating") },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
      { do: "awaitFocus", target: part("select", "trigger") },
    ],
    regions: ["#mount"],
  },
  {
    /** Controlled with no handler that follows: the caller's value stays. */
    component: "ProductGrid",
    name: "sort, controlled: order chosen",
    props: propsOf(PRODUCT_GRID_CASES, "sort, controlled"),
    steps: [
      ...openViaTrigger("select"),
      { do: "click", target: option("featured") },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
      { do: "awaitFocus", target: part("select", "trigger") },
    ],
    regions: ["#mount"],
  },
  {
    component: "ProductGrid",
    name: "first product focused",
    props: FULL,
    steps: [
      { do: "focus", target: LINK },
      { do: "awaitFocus", target: LINK },
    ],
    regions: ["#mount"],
  },
  {
    /** A click on an add button reports the product and changes nothing in the block. */
    component: "ProductGrid",
    name: "add button clicked",
    props: FULL,
    steps: [
      { do: "click", target: ADD },
      { do: "awaitFocus", target: ADD },
    ],
    regions: ["#mount"],
  },
];

/** Any ProductGrid scenario may hold a Select: see HIDDEN_SELECT_TEXT. */
const scenarios: BrowserScenario[] = compared.map((scenario) => ({
  ...scenario,
  allowTextIn: [HIDDEN_SELECT_TEXT],
}));

export default scenarios;
