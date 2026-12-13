import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { COLLECTION_HEADER_CASES } from "../fixtures/blockCollectionHeader.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** Tab values are "all" and each category's position: see blockCollectionHeader.ts. */
const tab = (value: string) => `${part("tabs", "trigger")}[data-value="${value}"]`;
/**
 * The panel belonging to a tab, found through the trigger it names, as in
 * Tabs.ts. The stylesheet hides every panel here, but the `hidden` attribute
 * on the one that lost the selection is still the last thing to settle.
 */
const panelOf = (value: string) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${value}"]`;
const CLEAR = "button.input-affix__action";
const CONTROL = ".field__control";

const FILTERED = propsOf(COLLECTION_HEADER_CASES, "filter");
const BOTH = propsOf(COLLECTION_HEADER_CASES, "featured");

/**
 * Every case once mounted, then the two controls: a tab chosen by pointer and
 * by keyboard (the arrow keys reverse under rtl), and a search cleared.
 * Whether the page hears about either is the ports' unit tests' to check: the
 * block shows a change only in its own controls.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("CollectionHeader", COLLECTION_HEADER_CASES),
  ...staticScenarios("CollectionHeader", [
    { name: "rtl: featured, filter and search", props: BOTH },
    { name: "rtl: align/center", props: propsOf(COLLECTION_HEADER_CASES, "align/center") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "CollectionHeader",
    name: "category clicked",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("1") },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "CollectionHeader",
    name: "ArrowRight moves the filter",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("all") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${tab("0")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "CollectionHeader",
    name: "rtl: ArrowLeft moves the filter forward",
    dir: "rtl",
    props: FILTERED,
    steps: [
      { do: "click", target: tab("all") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${tab("0")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    /** A controlled category stays where the case holds it, whatever is clicked. */
    component: "CollectionHeader",
    name: "controlled category holds",
    props: propsOf(COLLECTION_HEADER_CASES, "controlled category"),
    steps: [
      { do: "click", target: tab("0") },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "wait", target: `${tab("2")}[data-selected]` },
    ],
    regions: ["#mount"],
  },
  {
    /** Clearing the search empties the box and puts focus back in it. */
    component: "CollectionHeader",
    name: "search cleared",
    props: propsOf(COLLECTION_HEADER_CASES, "default query"),
    steps: [
      { do: "click", target: CLEAR },
      { do: "wait", target: `${CONTROL}:not(.field__control--affix-end)` },
      { do: "awaitFocus", target: CONTROL },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
