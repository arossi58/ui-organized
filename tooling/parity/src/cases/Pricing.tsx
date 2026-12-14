import type { ComponentType } from "react";
import { Pricing as RPricing } from "@ui-organized/react-blocks";
import PricingFixture from "../fixtures/PricingFixture.svelte";
import VuePricingFixture from "../fixtures/vue/PricingFixture.vue";
// Each feature's check is a glyph, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { PRICING_CASES } from "../../browser/fixtures/blockInteractive.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A heading over a card per plan, with a switch between billing periods.
 * `slots`: see blockMarketing.ts. Which period is chosen after a click is the
 * browser scenarios' to compare.
 */
const spec: ParitySpec = {
  component: "Pricing",
  react: ({ slots, ...p }) => <RPricing {...(p as any)} {...slotProps(slots)} />,
  svelte: PricingFixture as unknown as ComponentType<any>,
  vue: VuePricingFixture as unknown as ComponentType<any>,
  cases: PRICING_CASES,
};

export default spec;
