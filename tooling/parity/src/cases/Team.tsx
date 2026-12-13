import type { ComponentType } from "react";
import { Team as RTeam } from "@ui-organized/react-blocks";
import TeamFixture from "../fixtures/TeamFixture.svelte";
import VueTeamFixture from "../fixtures/vue/TeamFixture.vue";
// The links' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { TEAM_CASES } from "../../browser/fixtures/blockTeam.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** The people behind a product. `slots` (`invite`): see blockTeam.ts. */
const spec: ParitySpec = {
  component: "Team",
  react: ({ slots, ...p }) => <RTeam {...(p as any)} {...slotProps(slots)} />,
  svelte: TeamFixture as unknown as ComponentType<any>,
  vue: VueTeamFixture as unknown as ComponentType<any>,
  exclude: '[data-scope="tooltip"][data-part="positioner"]',
  cases: TEAM_CASES,
  // A wall names each avatar in a Tooltip. React renders the closed tooltip's
  // positioner in place; the ports portal it, so the server sends none.
  exclude: '[data-scope="tooltip"][data-part="positioner"]',
};

export default spec;
