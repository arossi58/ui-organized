import type { ComponentType } from "react";
import { FAQ as RFAQ } from "@ui-organized/react-blocks";
import FAQFixture from "../fixtures/FAQFixture.svelte";
import VueFAQFixture from "../fixtures/vue/FAQFixture.vue";
// The Accordion's chevrons are glyphs, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { FAQ_CASES } from "../../browser/fixtures/blockInteractive.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A heading over an Accordion of questions. `slots`: see blockMarketing.ts.
 * Opening questions is the browser scenarios' to compare.
 */
const spec: ParitySpec = {
  component: "FAQ",
  react: ({ slots, ...p }) => <RFAQ {...(p as any)} {...slotProps(slots)} />,
  svelte: FAQFixture as unknown as ComponentType<any>,
  vue: VueFAQFixture as unknown as ComponentType<any>,
  cases: FAQ_CASES,
};

export default spec;
