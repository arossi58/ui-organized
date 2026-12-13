import type { ComponentType } from "react";
import { ProductGrid as RProductGrid } from "@ui-organized/react-blocks";
import ProductGridFixture from "../fixtures/ProductGridFixture.svelte";
import VueProductGridFixture from "../fixtures/vue/ProductGridFixture.vue";
import { PRODUCT_GRID_CASES, type ParityProduct } from "../../browser/fixtures/blockProductGrid.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Products under a toolbar. `slots`, and each product's `actions` as the
 * `item-actions` slot (React's `productActions`): see blockProductGrid.ts.
 */
const spec: ParitySpec = {
  component: "ProductGrid",
  react: ({ slots, products, ...p }) => {
    const actions = new Map(
      (products as ParityProduct[]).map((product) => [product.id, product.actions]),
    );
    return (
      <RProductGrid
        {...(p as any)}
        {...slotProps(slots)}
        products={(products as ParityProduct[]).map(({ actions: _, ...product }) => product)}
        productActions={(product) => {
          const text = actions.get(product.id);
          return text === undefined ? undefined : paritySlot("item-actions", text);
        }}
      />
    );
  },
  svelte: ProductGridFixture as unknown as ComponentType<any>,
  vue: VueProductGridFixture as unknown as ComponentType<any>,
  cases: PRODUCT_GRID_CASES,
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
