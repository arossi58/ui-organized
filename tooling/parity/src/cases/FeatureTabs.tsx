import type { ComponentType } from "react";
import { FeatureTabs as RFeatureTabs } from "@ui-organized/react-blocks";
import FeatureTabsFixture from "../fixtures/FeatureTabsFixture.svelte";
import VueFeatureTabsFixture from "../fixtures/vue/FeatureTabsFixture.vue";
// The items' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  FEATURE_TABS_CASES,
  type ParityFeatureTabsItem,
} from "../../browser/fixtures/blockFeatureTabs.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A product's features in tabs or an accordion. `slots`, and each item's
 * `media` as the `item-media` slot: see blockFeatureTabs.ts.
 */
const spec: ParitySpec = {
  component: "FeatureTabs",
  react: ({ slots, items, ...p }) => (
    <RFeatureTabs
      {...(p as any)}
      {...slotProps(slots)}
      items={(items as ParityFeatureTabsItem[]).map(({ media, ...item }) =>
        media === undefined ? item : { ...item, media: paritySlot("item-media", media) },
      )}
    />
  ),
  svelte: FeatureTabsFixture as unknown as ComponentType<any>,
  vue: VueFeatureTabsFixture as unknown as ComponentType<any>,
  cases: FEATURE_TABS_CASES,
};

export default spec;
