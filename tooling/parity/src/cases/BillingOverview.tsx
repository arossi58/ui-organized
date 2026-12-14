import type { ComponentType } from "react";
import { BillingOverview as RBillingOverview } from "@ui-organized/react-blocks";
import BillingOverviewFixture from "../fixtures/BillingOverviewFixture.svelte";
import VueBillingOverviewFixture from "../fixtures/vue/BillingOverviewFixture.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { BILLING_OVERVIEW_CASES } from "../../browser/fixtures/blockBillingOverview.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * An account's plan, usage, payment method and next invoice. `slots` (`actions`, `notice`, `planActions`, `paymentActions`, `invoices`): see
 * blockBillingOverview.ts. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "BillingOverview",
  react: ({ slots, as, ...p }) => (
    <RBillingOverview {...(p as any)} render={hostElement(as)} {...slotProps(slots)} />
  ),
  svelte: BillingOverviewFixture as unknown as ComponentType<any>,
  vue: VueBillingOverviewFixture as unknown as ComponentType<any>,
  cases: BILLING_OVERVIEW_CASES,
};

export default spec;
