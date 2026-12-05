import { staticScenarios, type BrowserScenario } from "./scenario.js";

/**
 * Angular is compared here only; the SSR gate covers the other three. One
 * scenario per component runs under rtl, where nothing in the markup changes:
 * the side is logical, so `end` is still `message--end`.
 */
const scenarios: BrowserScenario[] = [
  ...staticScenarios("Message", [
    { name: "avatar and header", props: { avatar: true, header: true, second: true } },
    { name: "end with footer", props: { align: "end", footer: true, bubbleVariant: "brand" } },
  ]),
  ...staticScenarios("MessageGroup", [
    { name: "start, avatar and header", props: { avatar: true, header: true } },
    { name: "end", props: { align: "end" } },
  ]),
  ...staticScenarios("Bubble", [
    { name: "outline", props: { variant: "outline" } },
    { name: "error with reactions", props: { variant: "error", reactions: true } },
    { name: "ghost", props: { variant: "ghost" } },
  ]),
  ...staticScenarios("MessageGroup", [
    { name: "rtl: end, avatar and header", props: { align: "end", avatar: true, header: true } },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
