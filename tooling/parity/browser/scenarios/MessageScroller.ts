import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Compared after mount, so each library's engine has run: a tall log that
 * opens at the end has its jump button inactive, and one that opens at the
 * start has it active. The rtl scenario changes nothing in the markup; the
 * button is centred and the scrollbar is the browser's.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("MessageScroller", [
    { name: "tall, at the end", props: { tall: true } },
    { name: "tall, opens at the start", props: { tall: true, defaultPosition: "start" } },
    { name: "streaming", props: { streaming: true, label: "Conversation with Jordan" } },
  ]),
  ...staticScenarios("MessageScroller", [
    { name: "rtl: tall, opens at the start", props: { tall: true, defaultPosition: "start" } },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
