import type { ComponentType } from "react";
import { CategoryFilters as RCategoryFilters } from "@ui-organized/react-blocks";
import CategoryFiltersFixture from "../fixtures/CategoryFiltersFixture.svelte";
import VueCategoryFiltersFixture from "../fixtures/vue/CategoryFiltersFixture.vue";
// The accordion's chevrons, the checkboxes' ticks and the chips' remove
// buttons are glyphs, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { CATEGORY_FILTERS_CASES } from "../../browser/fixtures/blockCategoryFilters.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The filters beside a list. `slots` is `children` only, and `as` is React's
 * `render`: see blockCategoryFilters.ts.
 */
const spec: ParitySpec = {
  component: "CategoryFilters",
  react: ({ slots, as, ...p }) => (
    <RCategoryFilters {...(p as any)} {...slotProps(slots)} render={hostElement(as)} />
  ),
  svelte: CategoryFiltersFixture as unknown as ComponentType<any>,
  vue: VueCategoryFiltersFixture as unknown as ComponentType<any>,
  cases: CATEGORY_FILTERS_CASES,
};

export default spec;
