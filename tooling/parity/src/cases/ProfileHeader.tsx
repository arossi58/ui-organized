import type { ComponentType } from "react";
import { ProfileHeader as RProfileHeader } from "@ui-organized/react-blocks";
import ProfileHeaderFixture from "../fixtures/ProfileHeaderFixture.svelte";
import VueProfileHeaderFixture from "../fixtures/vue/ProfileHeaderFixture.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { PROFILE_HEADER_CASES } from "../../browser/fixtures/blockProfileHeader.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The top of a person's page. `slots` (`cover`, `actions`, `tabs`): see
 * blockProfileHeader.ts. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "ProfileHeader",
  react: ({ slots, as, ...p }) => (
    <RProfileHeader {...(p as any)} render={hostElement(as)} {...slotProps(slots)} />
  ),
  svelte: ProfileHeaderFixture as unknown as ComponentType<any>,
  vue: VueProfileHeaderFixture as unknown as ComponentType<any>,
  cases: PROFILE_HEADER_CASES,
};

export default spec;
