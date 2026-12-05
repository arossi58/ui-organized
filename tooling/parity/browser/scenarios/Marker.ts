import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Angular is compared here only; the SSR gate covers the other three. The rtl
 * scenario changes nothing in the markup: `start` is logical, so the rule is
 * still drawn after the text and lands on its left.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Marker", [
    { name: "separator", props: { variant: "separator" } },
    { name: "border with icon", props: { variant: "border", icon: "check" } },
    { name: "live and pending at the start", props: { live: true, pending: true, align: "start" } },
  ]),
  ...staticScenarios("Marker", [
    { name: "rtl: separator at the start", props: { variant: "separator", align: "start" } },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
