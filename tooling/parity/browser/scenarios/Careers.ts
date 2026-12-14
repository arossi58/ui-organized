import { HIDDEN_SELECT_TEXT, part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { CAREERS_CASES } from "../fixtures/blockCareers.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** Filter values are "all" and each department's position: see blockCareers.ts. */
const tab = (value: string) => `${part("tabs", "trigger")}[data-value="${value}"]`;
const panelOf = (value: string) =>
  `${part("tabs", "content")}[aria-labelledby$="trigger-${value}"]`;
const option = (value: string) => `${part("select", "item")}[data-value="${value}"]`;
/** The live region is set in an effect after the change, so it settles last. */
const ANNOUNCED = ".block-careers__status:not(:empty)";

const TABS = propsOf(CAREERS_CASES, "default");
const SELECT = propsOf(CAREERS_CASES, "filter/select");

const compared: BrowserScenario[] = [
  ...staticScenarios("Careers", CAREERS_CASES),
  // rtl changes no markup but the filter's `dir`: start and end are logical.
  ...staticScenarios("Careers", [
    { name: "rtl: default", props: TABS },
    { name: "rtl: filter/select", props: SELECT },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    /** The chosen tab's panel takes the openings, and the one it left is emptied. */
    component: "Careers",
    name: "department tab clicked",
    props: TABS,
    // As Tabs' scenario: the losing panel is the last thing to settle.
    steps: [
      { do: "click", target: tab("1") },
      { do: "wait", target: `${tab("1")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: `${panelOf("1")} .block-careers__groups` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    /** Support has no opening, so its panel holds `noJobs` and the region says none. */
    component: "Careers",
    name: "empty department tab clicked",
    props: TABS,
    steps: [
      { do: "click", target: tab("2") },
      { do: "wait", target: `${tab("2")}[data-selected]` },
      { do: "wait", target: `${panelOf("all")}[hidden]` },
      { do: "wait", target: `${panelOf("2")} .block-careers__empty` },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Careers",
    name: "ArrowRight selects the next department",
    props: TABS,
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
    component: "Careers",
    name: "rtl: ArrowLeft selects the next department",
    dir: "rtl",
    props: TABS,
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
  {
    component: "Careers",
    name: "select open",
    props: SELECT,
    steps: [
      { do: "click", target: part("select", "trigger") },
      { do: "wait", target: `${part("select", "content")}[data-state="open"]` },
    ],
    regions: [part("select", "positioner"), "#mount"],
  },
  {
    /** Choosing a department closes the list, narrows the openings and says how many are left. */
    component: "Careers",
    name: "select: department chosen",
    props: SELECT,
    steps: [
      { do: "click", target: part("select", "trigger") },
      { do: "wait", target: `${part("select", "content")}[data-state="open"]` },
      { do: "click", target: option("1") },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
      { do: "awaitFocus", target: part("select", "trigger") },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
];

/** Any Careers scenario may hold a Select: see HIDDEN_SELECT_TEXT. */
const scenarios: BrowserScenario[] = compared.map((scenario) => ({
  ...scenario,
  allowTextIn: [HIDDEN_SELECT_TEXT],
}));

export default scenarios;
