import { staticScenarios, type BrowserScenario } from "./scenario.js";

const scenarios: BrowserScenario[] = staticScenarios("AvatarLabel", [
  { name: "name", props: { name: "Vinny Rossi" } },
  { name: "description", props: { name: "Vinny Rossi", description: "vinny@example.com" } },
  { name: "size/xl", props: { name: "Vinny Rossi", description: "vinny@example.com", size: "xl" } },
  { name: "status + verified", props: { name: "Vinny Rossi", status: "away", verified: true } },
]);

export default scenarios;
