import type { ComponentType } from "react";
import { SplitSection as RSplitSection } from "@ui-organized/react-blocks";
import SplitSectionFixture from "../fixtures/SplitSectionFixture.svelte";
import VueSplitSectionFixture from "../fixtures/vue/SplitSectionFixture.vue";
import { SPLIT_SECTION_CASES } from "../../browser/fixtures/blockMarketing.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A heading and its content beside media. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "SplitSection",
  react: ({ slots, ...p }) => <RSplitSection {...(p as any)} {...slotProps(slots)} />,
  svelte: SplitSectionFixture as unknown as ComponentType<any>,
  vue: VueSplitSectionFixture as unknown as ComponentType<any>,
  cases: SPLIT_SECTION_CASES,
};

export default spec;
