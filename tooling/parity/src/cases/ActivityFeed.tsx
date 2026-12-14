import type { ComponentType } from "react";
import { ActivityFeed as RActivityFeed } from "@ui-organized/react-blocks";
import ActivityFeedFixture from "../fixtures/ActivityFeedFixture.svelte";
import VueActivityFeedFixture from "../fixtures/vue/ActivityFeedFixture.vue";
// The items' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { ACTIVITY_FEED_CASES } from "../../browser/fixtures/blockActivityFeed.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * What happened, newest first. `slots` are `actions`, `empty` and `footer`, and
 * `activatable` passes an item-activate callback that does nothing: see
 * blockActivityFeed.ts.
 */
const spec: ParitySpec = {
  component: "ActivityFeed",
  react: ({ slots, activatable, ...p }) => (
    <RActivityFeed
      {...(p as any)}
      {...slotProps(slots)}
      onItemActivate={activatable ? () => {} : undefined}
    />
  ),
  svelte: ActivityFeedFixture as unknown as ComponentType<any>,
  vue: VueActivityFeedFixture as unknown as ComponentType<any>,
  cases: ACTIVITY_FEED_CASES,
};

export default spec;
