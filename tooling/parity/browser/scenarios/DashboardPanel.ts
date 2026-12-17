import {
  CLICKED,
  HIDDEN_SELECT_TEXT,
  openViaTrigger,
  part,
  type BrowserScenario,
} from "./scenario.js";
import { DASHBOARD_PANEL_CASES } from "../fixtures/blockDashboardPanel.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** A segment by its value, as in SegmentedControl.ts. */
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;
const option = (value: string) => `${part("select", "item")}[data-value="${value}"]`;

const RANGE = propsOf(DASHBOARD_PANEL_CASES, "range");
const SELECT = propsOf(DASHBOARD_PANEL_CASES, "rangeControl/select");

/** Every case with a Select in it carries the hidden native control's text allowance. */
const hasSelect = (props: { rangeControl?: string; range?: { options: unknown[] } }) =>
  props.rangeControl === "select" && !!props.range?.options.length;

/**
 * Every case once mounted, then the range: a segment chosen by pointer and by
 * keyboard (the arrow keys reverse under rtl), a controlled range that holds,
 * and the select opened and chosen from. Whether the page hears about a
 * choice is the ports' unit tests' to check: the block shows a change only in
 * its own control.
 */
const scenarios: BrowserScenario[] = [
  ...DASHBOARD_PANEL_CASES.map(
    ({ name, props }): BrowserScenario => ({
      component: "DashboardPanel",
      name,
      props,
      steps: [],
      regions: ["#mount"],
      ...(hasSelect(props) ? { allowTextIn: [HIDDEN_SELECT_TEXT] } : {}),
    }),
  ),
  ...["everything", "stats, every shape", "state/loading"].map(
    (name): BrowserScenario => ({
      component: "DashboardPanel",
      name: `rtl: ${name}`,
      dir: "rtl",
      props: propsOf(DASHBOARD_PANEL_CASES, name),
      steps: [],
      regions: ["#mount"],
    }),
  ),
  {
    /**
     * Clicking a segment's `<label>` checks and focuses its radio, and the
     * indicator is measured again where the selection lands.
     */
    component: "DashboardPanel",
    name: "range clicked",
    props: RANGE,
    steps: [
      { do: "click", target: segment("30d") },
      { do: "wait", target: `${segment("30d")}${CLICKED}` },
      { do: "awaitFocus", target: part("segment-group", "item") },
    ],
    regions: ["#mount"],
  },
  {
    component: "DashboardPanel",
    name: "ArrowRight moves the range",
    props: RANGE,
    steps: [
      { do: "click", target: segment("7d") },
      { do: "wait", target: `${segment("7d")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: `${segment("30d")}[data-state="checked"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "DashboardPanel",
    name: "rtl: ArrowLeft moves the range forward",
    dir: "rtl",
    props: RANGE,
    steps: [
      { do: "click", target: segment("7d") },
      { do: "wait", target: `${segment("7d")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: `${segment("30d")}[data-state="checked"]` },
    ],
    regions: ["#mount"],
  },
  {
    /** A controlled range stays where the case holds it, whatever is clicked. */
    component: "DashboardPanel",
    name: "controlled range holds",
    props: propsOf(DASHBOARD_PANEL_CASES, "range, controlled"),
    steps: [
      { do: "click", target: segment("7d") },
      { do: "wait", target: `${segment("7d")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "wait", target: `${segment("12m")}[data-state="checked"]` },
    ],
    regions: ["#mount"],
  },
  {
    component: "DashboardPanel",
    name: "select opened",
    props: SELECT,
    steps: openViaTrigger("select"),
    regions: [part("select", "positioner"), "#mount"],
    allowTextIn: [HIDDEN_SELECT_TEXT],
  },
  {
    /** Choosing closes the list and puts the choice in the trigger. */
    component: "DashboardPanel",
    name: "select chosen",
    props: SELECT,
    steps: [
      ...openViaTrigger("select"),
      { do: "click", target: option("30d") },
      { do: "wait", target: `${part("select", "trigger")}[data-state="closed"]` },
    ],
    regions: ["#mount"],
    allowTextIn: [HIDDEN_SELECT_TEXT],
  },
];

export default scenarios;
