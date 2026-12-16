import { part, staticScenarios, type BrowserScenario } from "./scenario.js";
import { TEAM_CASES } from "../fixtures/blockTeam.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the one state Team has: a wall avatar's tooltip,
 * opened by hover on a picture and by focus on a link. The tooltip portals, so
 * its positioner is a region of its own. The rtl scenarios are the list, the
 * one variant whose row has sides, and the wall, whose triggers carry `dir`.
 */
const wall = propsOf(TEAM_CASES, "variant/wall, invite");
const open = `${part("tooltip", "content")}[data-state="open"]`;
const regions = [`${part("tooltip", "positioner")}:has(${open})`, "#mount"];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Team", TEAM_CASES),
  {
    component: "Team",
    name: "wall: a picture's tooltip on hover",
    props: wall,
    steps: [
      { do: "hover", target: '.block-team__wall-avatar[aria-label="Tony Soprano"]' },
      { do: "wait", target: open },
    ],
    regions,
  },
  {
    component: "Team",
    name: "wall: a link's tooltip on focus",
    props: wall,
    steps: [
      { do: "focus", target: '.block-team__wall-link[aria-label="Vinny Rossi"]' },
      { do: "wait", target: open },
    ],
    regions,
  },
  ...staticScenarios("Team", [
    { name: "rtl: variant/list", props: propsOf(TEAM_CASES, "variant/list") },
    { name: "rtl: variant/wall", props: wall },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
];

export default scenarios;
