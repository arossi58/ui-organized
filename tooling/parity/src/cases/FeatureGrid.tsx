import type { ComponentType } from "react";
import { FeatureGrid as RFeatureGrid } from "@ui-organized/react-blocks";
import FeatureGridFixture from "../fixtures/FeatureGridFixture.svelte";
import VueFeatureGridFixture from "../fixtures/vue/FeatureGridFixture.vue";
// The items' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  FEATURE_GRID_CASES,
  type ParityFeatureItem,
} from "../../browser/fixtures/blockMarketing.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A heading over a grid of features. `slots`, and each item's `media` as the
 * `item-media` slot: see blockMarketing.ts.
 */
const spec: ParitySpec = {
  component: "FeatureGrid",
  react: ({ slots, items, ...p }) => (
    <RFeatureGrid
      {...(p as any)}
      {...slotProps(slots)}
      items={(items as ParityFeatureItem[]).map(({ media, ...item }) =>
        media === undefined ? item : { ...item, media: paritySlot("item-media", media) },
      )}
    />
  ),
  svelte: FeatureGridFixture as unknown as ComponentType<any>,
  vue: VueFeatureGridFixture as unknown as ComponentType<any>,
  cases: FEATURE_GRID_CASES,
};

export default spec;
