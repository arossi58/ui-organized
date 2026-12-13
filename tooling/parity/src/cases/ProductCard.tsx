import type { ComponentType } from "react";
import { ProductCard as RProductCard } from "@ui-organized/react-blocks";
import ProductCardFixture from "../fixtures/ProductCardFixture.svelte";
import VueProductCardFixture from "../fixtures/vue/ProductCardFixture.vue";
import { PRODUCT_CARD_CASES } from "../../browser/fixtures/blockProductCard.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** One product as a card. `slots`, and `as` for React's `render`: see blockProductCard.ts. */
const spec: ParitySpec = {
  component: "ProductCard",
  react: ({ slots, as, class: className, ...p }) => (
    <RProductCard
      {...(p as any)}
      {...slotProps(slots)}
      render={hostElement(as)}
      className={className as string | undefined}
    />
  ),
  svelte: ProductCardFixture as unknown as ComponentType<any>,
  vue: VueProductCardFixture as unknown as ComponentType<any>,
  cases: PRODUCT_CARD_CASES,
};

export default spec;
