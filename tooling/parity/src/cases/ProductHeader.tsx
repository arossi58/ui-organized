import type { ComponentType } from "react";
import { ProductHeader as RProductHeader } from "@ui-organized/react-blocks";
import ProductHeaderFixture from "../fixtures/ProductHeaderFixture.svelte";
import VueProductHeaderFixture from "../fixtures/vue/ProductHeaderFixture.vue";
// The carousel's arrows, the quantity's steppers and the Select's chevron are
// glyphs, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { PRODUCT_HEADER_CASES } from "../../browser/fixtures/blockProductHeader.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The top of one product's page: a gallery beside a buy box. `slots` are
 * `actions`, `details` and `children`: see blockProductHeader.ts.
 */
const spec: ParitySpec = {
  component: "ProductHeader",
  react: ({ slots, ...p }) => <RProductHeader {...(p as any)} {...slotProps(slots)} />,
  svelte: ProductHeaderFixture as unknown as ComponentType<any>,
  vue: VueProductHeaderFixture as unknown as ComponentType<any>,
  cases: PRODUCT_HEADER_CASES,
  // A sort or a `select` option is the library Select, so its spec's two
  // allowances apply here for the same reasons (cases/Select.tsx).
  exclude: '[data-scope="select"][data-part="positioner"]',
  allowTextIn: [
    {
      selector: "select option",
      reason:
        "Ark Vue's HiddenSelect renders an option's text through the collection's " +
        "path join. The element is the hidden native select, aria-hidden and " +
        "visually hidden; the submitted value is the option's `value`. See " +
        "cases/Select.tsx, which asserts the element stays aria-hidden.",
    },
  ],
};

export default spec;
