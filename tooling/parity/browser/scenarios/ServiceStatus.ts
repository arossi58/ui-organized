import { part, staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { SERVICE_STATUS_CASES } from "../fixtures/blockServiceStatus.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the one state ServiceStatus has: a row of ticks.
 *
 * A tick says its label in a tooltip, on hover and on focus from the
 * keyboard. The tooltip portals, so its positioner is a region of its own, as
 * in Team.ts.
 *
 * A row is one tab stop, the newest tick, and the arrow keys, Home and End
 * move the stop with focus (see blockServiceStatus.ts). A move leaves its
 * tick and arrives at the next a task later, so every key is followed by a
 * wait for focus, then for the tick's tooltip: by then the page has been
 * driven from the keyboard, which is when focus opens one.
 */
const EVERY = propsOf(SERVICE_STATUS_CASES, "every state");

const open = `${part("tooltip", "content")}[data-state="open"]`;
const regions = [`${part("tooltip", "positioner")}:has(${open})`, "#mount"];

/** The first row's tick `n` from the newest, counted from 1. */
const tick = (n: number) =>
  `.block-service-status__service:first-child .block-service-status__tick-item:nth-last-child(${n}) > button`;
/** Its tick `n` from the oldest. */
const oldest = (n: number) =>
  `.block-service-status__service:first-child .block-service-status__tick-item:nth-child(${n}) > button`;

/** A key, then the tick focus lands on, its being the row's stop, and its tooltip. */
const press = (key: string, lands: string): Step[] => [
  { do: "press", key },
  { do: "awaitFocus", target: lands },
  { do: "wait", target: `${lands}[tabindex="0"]` },
  { do: "wait", target: open },
];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("ServiceStatus", SERVICE_STATUS_CASES),
  ...staticScenarios("ServiceStatus", [
    { name: "rtl: everything", props: propsOf(SERVICE_STATUS_CASES, "everything") },
    { name: "rtl: overall", props: propsOf(SERVICE_STATUS_CASES, "overall") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "ServiceStatus",
    name: "a tick's tooltip on hover",
    props: EVERY,
    steps: [
      { do: "hover", target: oldest(3) },
      { do: "wait", target: open },
    ],
    regions,
  },
  {
    component: "ServiceStatus",
    name: "ArrowLeft moves to the tick before",
    props: EVERY,
    steps: [{ do: "focus", target: tick(1) }, ...press("ArrowLeft", tick(2))],
    regions,
  },
  {
    component: "ServiceStatus",
    name: "Home moves to the oldest tick, End back to the newest",
    props: EVERY,
    steps: [
      { do: "focus", target: tick(1) },
      ...press("Home", oldest(1)),
      ...press("ArrowRight", oldest(2)),
      ...press("End", tick(1)),
    ],
    regions,
  },
  {
    /** At the newest tick there is nowhere to go: the stop stays. */
    component: "ServiceStatus",
    name: "ArrowRight at the newest tick stays",
    props: EVERY,
    steps: [
      { do: "focus", target: tick(1) },
      ...press("ArrowLeft", tick(2)),
      ...press("ArrowRight", tick(1)),
      { do: "press", key: "ArrowRight" },
      { do: "awaitFocus", target: tick(1) },
    ],
    regions: ["#mount"],
  },
  {
    component: "ServiceStatus",
    name: "rtl: ArrowRight moves to the tick before",
    dir: "rtl",
    props: EVERY,
    steps: [{ do: "focus", target: tick(1) }, ...press("ArrowRight", tick(2))],
    regions,
  },
];

export default scenarios;
