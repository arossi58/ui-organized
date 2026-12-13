import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { propsOf } from "../fixtures/blockMarketing.js";
import { PAGE_LOADER_CASES, SOON } from "../fixtures/blockPageLoader.js";

/**
 * Every case once mounted. The cases with a delay use one no run outlasts, so
 * a static capture is the loader still waiting: its empty wrapper, or its
 * children untouched.
 *
 * Then the state PageLoader has, which only the browser sees: a delay that
 * passes. The indicator arrives after mount, and with it the wrapper's
 * `--active` class and the children's `aria-busy` and `inert`; each scenario
 * waits for the indicator and compares what is there then.
 *
 * The rtl scenarios are the bar, the one part with a direction: Progress
 * carries the page's `dir`, and its sweep runs the other way.
 */
const INDICATOR = ".block-page-loader--active > .block-page-loader__indicator";

const delayed = (name: string, props: Record<string, unknown>): BrowserScenario => ({
  component: "PageLoader",
  name: `delay passed: ${name}`,
  props: { ...props, delay: SOON },
  steps: [{ do: "wait", target: INDICATOR }],
  regions: ["#mount"],
});

const scenarios: BrowserScenario[] = [
  ...staticScenarios("PageLoader", PAGE_LOADER_CASES),
  delayed("spinner", propsOf(PAGE_LOADER_CASES, "default")),
  delayed("label shown", propsOf(PAGE_LOADER_CASES, "label shown")),
  delayed("bar", propsOf(PAGE_LOADER_CASES, "variant/bar")),
  delayed("fill", propsOf(PAGE_LOADER_CASES, "fill")),
  delayed("children", propsOf(PAGE_LOADER_CASES, "children")),
  delayed("children, bar", propsOf(PAGE_LOADER_CASES, "children, bar")),
  ...staticScenarios("PageLoader", [
    { name: "rtl: variant/bar", props: propsOf(PAGE_LOADER_CASES, "variant/bar") },
    { name: "rtl: children, bar", props: propsOf(PAGE_LOADER_CASES, "children, bar") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
