import type { ComponentType } from "react";
import { Timeline as RTimeline } from "@ui-organized/react-blocks";
import TimelineFixture from "../fixtures/TimelineFixture.svelte";
import VueTimelineFixture from "../fixtures/vue/TimelineFixture.vue";
// The items' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { TIMELINE_CASES, type ParityTimelineItem } from "../../browser/fixtures/blockTimeline.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Dated entries along a line. Each item's `media` is the `item-media` slot:
 * see blockTimeline.ts.
 */
const spec: ParitySpec = {
  component: "Timeline",
  react: ({ slots, items, ...p }) => (
    <RTimeline
      {...(p as any)}
      {...slotProps(slots)}
      items={(items as ParityTimelineItem[]).map(({ media, ...item }) =>
        media === undefined ? item : { ...item, media: paritySlot("item-media", media) },
      )}
    />
  ),
  svelte: TimelineFixture as unknown as ComponentType<any>,
  vue: VueTimelineFixture as unknown as ComponentType<any>,
  cases: TIMELINE_CASES,
};

export default spec;
