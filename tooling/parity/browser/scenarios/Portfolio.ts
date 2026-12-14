import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { PORTFOLIO_CASES } from "../fixtures/blockPortfolio.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** Tab values are "all" and each category's position: see blockPortfolio.ts. */
const tab = (value: string) => `${part("tabs", "trigger")}[data-value="${value}"]`;
const panelOf = (value: string) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${value}"]`;
/** The live region is set in an effect after the change, so it settles last. */
const ANNOUNCED = ".block-portfolio__status:not(:empty)";

const FILTERED = propsOf(PORTFOLIO_CASES, "filter");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Portfolio", PORTFOLIO_CASES),
  // rtl changes no markup but the tabs' `dir`: start and end are logical.
  ...staticScenarios("Portfolio", [
    { name: "rtl: filter", props: FILTERED },
    { name: "rtl: variant/masonry", props: propsOf(PORTFOLIO_CASES, "variant/masonry") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    /** The list moves to the chosen tab's panel, and the count is announced. */
    component: "Portfolio",
    name: "category clicked",
    props: FILTERED,
    // As Tabs' scenario: the losing panel is the last of the tabs to settle.
    steps: [
      { do: "click", target: tab("1") },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: `${panelOf("1")} .block-portfolio__list` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    /** A category that holds nothing shows `noResults` in its panel. */
    component: "Portfolio",
    name: "empty category clicked",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("3") },
      { do: "wait", target: `${tab("3")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: `${panelOf("3")} .block-portfolio__empty` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    /** And back to all: the list returns to the first panel. */
    component: "Portfolio",
    name: "back to all",
    props: propsOf(PORTFOLIO_CASES, "filter, defaultCategory"),
    steps: [
      { do: "click", target: tab("all") },
      { do: "wait", target: `${tab("all")}[data-selected]` },
      { do: "wait", target: `${panelOf("1")}[hidden]` },
      { do: "wait", target: `${panelOf("all")} .block-portfolio__list` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Portfolio",
    name: "ArrowRight selects the next category",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("all") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${tab("0")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Portfolio",
    name: "rtl: ArrowLeft selects the next category",
    dir: "rtl",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("all") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${tab("0")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
