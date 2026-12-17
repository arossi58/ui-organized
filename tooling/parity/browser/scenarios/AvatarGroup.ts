import { staticScenarios, type BrowserScenario } from "./scenario.js";

const MEMBERS = [{ name: "Vinny Rossi" }, { name: "Tony Soprano" }, { name: "Carmela Soprano" }, { name: "Paulie Gualtieri" }, { name: "Christopher Moltisanti" }];

const scenarios: BrowserScenario[] = staticScenarios("AvatarGroup", [
  { name: "all", props: { items: MEMBERS } },
  // max counts the +N: four slots is three avatars and +2.
  { name: "max", props: { items: MEMBERS, max: 4, label: "Project members" } },
  { name: "size/xs", props: { items: MEMBERS, max: 3, size: "xs" } },
  { name: "size/xl rounded", props: { items: MEMBERS, max: 3, size: "xl", shape: "rounded" } },
]);

export default scenarios;
