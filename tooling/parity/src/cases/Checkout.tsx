import { useState, type ComponentType } from "react";
import { Checkout as RCheckout } from "@ui-organized/react-blocks";
import CheckoutFixture from "../fixtures/CheckoutFixture.svelte";
import VueCheckoutFixture from "../fixtures/vue/CheckoutFixture.vue";
// The Select's and the Alert's glyphs resolve through the stub icon set.
import "../fixtures/reactIcons.js";
import { CHECKOUT_CASES, type CheckoutCaseProps } from "../../browser/fixtures/blockCheckout.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * React's fixture. Each section's `content` is the `item-content` slot, and
 * `respond` plays the caller: see blockCheckout.ts.
 */
function CheckoutCase({ slots, respond, status, sections, ...p }: CheckoutCaseProps) {
  const [answered, setAnswered] = useState<"submitting" | "error">();
  return (
    <RCheckout
      {...(p as any)}
      {...slotProps(slots)}
      sections={sections.map(({ content, ...section }) =>
        content === undefined
          ? section
          : { ...section, content: paritySlot("item-content", content) },
      )}
      status={answered ?? status}
      onCheckoutSubmit={respond ? () => setAnswered(respond) : undefined}
    />
  );
}

/** Checkout. `slots`, a section's `content` and `respond`: see blockCheckout.ts. */
const spec: ParitySpec = {
  component: "Checkout",
  react: (props) => <CheckoutCase {...(props as CheckoutCaseProps)} />,
  svelte: CheckoutFixture as unknown as ComponentType<any>,
  vue: VueCheckoutFixture as unknown as ComponentType<any>,
  cases: CHECKOUT_CASES,
  // A `select` field is the library Select, so its spec's exclusion applies
  // here for the same reason (cases/Select.tsx): React renders the closed
  // popup's positioner in place where the ports portal it.
  exclude: '[data-scope="select"][data-part="positioner"]',
};

export default spec;
