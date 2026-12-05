import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Compared after mount, then after the reader opens and closes a step's
 * details. Each wait is for the settled state, after the panel's animation:
 * open, it reports no `data-state`; closed, it's hidden.
 */
const TRIGGER = ".trace-step__header";
const SETTLED_OPEN = ".trace-step__panel:not([data-state])";
const SETTLED_CLOSED = '.trace-step__panel[data-state="closed"][hidden]';

const EVERY_STATUS = [
  { title: "Looked up order #10471", description: "Shipped Monday", details: "UPS, 1Z 999 AA1." },
  { title: "Checked delivery", status: "running", details: "Asking the carrier." },
  { title: "Booked a redelivery", status: "error", description: "No slots this week" },
  { title: "Email a receipt", status: "pending" },
];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Trace", [
    { name: "every status", props: { label: "How Jordan checked", steps: EVERY_STATUS } },
    {
      name: "details, open to start",
      props: {
        steps: [{ title: "Looked up order", defaultOpen: true, details: "Shipped Monday by UPS." }],
      },
    },
  ]),
  {
    component: "Trace",
    name: "reader opens the details",
    props: { steps: [{ title: "Looked up order", details: "Shipped Monday by UPS." }] },
    steps: [
      { do: "click", target: TRIGGER },
      { do: "wait", target: SETTLED_OPEN },
    ],
    regions: ["#mount"],
  },
  {
    component: "Trace",
    name: "reader closes a running step",
    props: {
      steps: [{ title: "Checked delivery", status: "running", details: "Asking the carrier." }],
    },
    steps: [
      { do: "wait", target: SETTLED_OPEN },
      { do: "click", target: TRIGGER },
      { do: "wait", target: SETTLED_CLOSED },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("Trace", [{ name: "rtl: every status", props: { steps: EVERY_STATUS } }]).map(
    (scenario) => ({ ...scenario, dir: "rtl" as const }),
  ),
];

export default scenarios;
