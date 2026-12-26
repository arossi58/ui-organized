import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { FEATURE_TABS_CASES } from "../fixtures/blockFeatureTabs.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** Tabs and accordion items are keyed by position: see blockFeatureTabs.ts. */
const tab = (index: number) => `${part("tabs", "trigger")}[data-value="${index}"]`;
const panelOf = (index: number) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${index}"]`;
const trigger = (index: number) =>
  `${part("accordion", "item-trigger")}[data-controls$=":${index}"]`;

const TABS = propsOf(FEATURE_TABS_CASES, "default");
const ACCORDION = propsOf(FEATURE_TABS_CASES, "variant/accordion");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("FeatureTabs", FEATURE_TABS_CASES),
  // rtl changes no markup: start and end are logical, so these pin that down.
  ...staticScenarios("FeatureTabs", [
    { name: "rtl: default", props: TABS },
    { name: "rtl: variant/accordion", props: ACCORDION },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "FeatureTabs",
    name: "second tab clicked",
    props: TABS,
    // As Tabs' scenario: the losing panel is the last thing to settle.
    steps: [
      { do: "click", target: tab(1) },
      { do: "wait", target: `${tab(1)}[data-selected]` },
      { do: "wait", target: `${panelOf(0)}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "FeatureTabs",
    name: "ArrowRight selects the next tab",
    props: TABS,
    steps: [
      { do: "click", target: tab(0) },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${tab(1)}[data-selected]` },
      { do: "wait", target: `${panelOf(0)}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "FeatureTabs",
    name: "rtl: ArrowLeft selects the next tab",
    dir: "rtl",
    props: TABS,
    steps: [
      { do: "click", target: tab(0) },
      { do: "awaitFocus", target: part("tabs", "list") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${tab(1)}[data-selected]` },
      { do: "wait", target: `${panelOf(0)}[hidden]` },
    ],
    regions: ["#mount"],
  },
  {
    /** Opening another item closes the first and swaps the side column's media. */
    component: "FeatureTabs",
    name: "accordion: another item opened",
    props: ACCORDION,
    steps: [
      { do: "click", target: trigger(2) },
      { do: "wait", target: `${trigger(2)}[data-state="open"]` },
      { do: "wait", target: `${trigger(0)}[data-state="closed"]` },
    ],
    regions: ["#mount"],
  },
  {
    /**
     * One item is always open: a click on the open trigger focuses it and
     * leaves it open. Ark's single mode would collapse it; the block refuses an
     * empty value, so a port that hands Ark's change straight back fails here.
     */
    component: "FeatureTabs",
    name: "accordion: the open item stays open",
    props: ACCORDION,
    steps: [
      { do: "click", target: trigger(0) },
      { do: "awaitFocus", target: trigger(0) },
      { do: "wait", target: `${trigger(0)}[data-state="open"]` },
    ],
    regions: ["#mount"],
  },
  {
    /** Equal items in new objects keep the open panel's link, and focus on it (#269). */
    component: "FeatureTabs",
    name: "the action link kept through equal items",
    props: TABS,
    steps: [
      { do: "focus", target: ".block-feature-tabs__action a" },
      { do: "awaitFocus", target: ".block-feature-tabs__action a" },
      { do: "copyProps" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
