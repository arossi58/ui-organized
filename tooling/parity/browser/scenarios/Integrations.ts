import { part, CLICKED, staticScenarios, type BrowserScenario } from "./scenario.js";
import { INTEGRATIONS_CASES } from "../fixtures/blockIntegrations.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** Filter values are "all" and each category's position: see blockIntegrations.ts. */
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const CLEAR = "button.input-affix__action";
const CONTROL = ".field__control";
/** The live region is set in an effect after the change, so it settles last. */
const ANNOUNCED = ".block-integrations__status:not(:empty)";

const FILTERED = propsOf(INTEGRATIONS_CASES, "filter");
const BOTH = propsOf(INTEGRATIONS_CASES, "align/center");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Integrations", INTEGRATIONS_CASES),
  ...staticScenarios("Integrations", [
    { name: "rtl: filter and search", props: { ...BOTH, align: "start" } },
    { name: "rtl: variant/cards", props: propsOf(INTEGRATIONS_CASES, "variant/cards") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "Integrations",
    name: "category clicked",
    props: FILTERED,
    steps: [
      { do: "click", target: segment("1") },
      { do: "wait", target: `${segment("1")}${CLICKED}` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Integrations",
    name: "ArrowRight moves the filter",
    props: FILTERED,
    steps: [
      { do: "click", target: segment("all") },
      { do: "wait", target: `${segment("all")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${segment("0")}[data-state="checked"]` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Integrations",
    name: "rtl: ArrowLeft moves the filter forward",
    dir: "rtl",
    props: FILTERED,
    steps: [
      { do: "click", target: segment("all") },
      { do: "wait", target: `${segment("all")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${segment("0")}[data-state="checked"]` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    /** Clearing a search that found nothing brings every integration back. */
    component: "Integrations",
    name: "search cleared",
    props: propsOf(INTEGRATIONS_CASES, "no results"),
    steps: [
      { do: "click", target: CLEAR },
      { do: "wait", target: `${CONTROL}:not(.field__control--affix-end)` },
      { do: "awaitFocus", target: CONTROL },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
