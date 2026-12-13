import type { ComponentType } from "react";
import { Testimonials as RTestimonials } from "@ui-organized/react-blocks";
import TestimonialsFixture from "../fixtures/TestimonialsFixture.svelte";
import VueTestimonialsFixture from "../fixtures/vue/TestimonialsFixture.vue";
// The stars, the carousel's arrows and the marquee's button are glyphs, drawn
// from the stub icon set.
import "../fixtures/reactIcons.js";
import {
  TESTIMONIALS_CASES,
  type ParityTestimonial,
} from "../../browser/fixtures/blockInteractive.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A heading over quotes in a grid, a carousel, a marquee or set large.
 * `slots`, and each item's `logo` as the `item-logo` slot: see
 * blockMarketing.ts. A carousel's pages and a marquee's copies are measured,
 * so the browser scenarios are where those two are compared moving.
 */
const spec: ParitySpec = {
  component: "Testimonials",
  react: ({ slots, items, ...p }) => (
    <RTestimonials
      {...(p as any)}
      {...slotProps(slots)}
      items={(items as ParityTestimonial[]).map(({ logo, ...item }) =>
        logo === undefined ? item : { ...item, logo: paritySlot("item-logo", logo) },
      )}
    />
  ),
  svelte: TestimonialsFixture as unknown as ComponentType<any>,
  vue: VueTestimonialsFixture as unknown as ComponentType<any>,
  cases: TESTIMONIALS_CASES,
};

export default spec;
