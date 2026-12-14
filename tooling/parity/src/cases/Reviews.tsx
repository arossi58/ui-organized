import type { ComponentType } from "react";
import { Reviews as RReviews } from "@ui-organized/react-blocks";
import ReviewsFixture from "../fixtures/ReviewsFixture.svelte";
import VueReviewsFixture from "../fixtures/vue/ReviewsFixture.vue";
// The stars are a glyph, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { REVIEWS_CASES } from "../../browser/fixtures/blockReviews.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A summary of scores over the reviews. `slots` (`actions`, `action`,
 * `footer`, `noReviews`): see blockReviews.ts.
 */
const spec: ParitySpec = {
  component: "Reviews",
  react: ({ slots, ...p }) => <RReviews {...(p as any)} {...slotProps(slots)} />,
  svelte: ReviewsFixture as unknown as ComponentType<any>,
  vue: VueReviewsFixture as unknown as ComponentType<any>,
  cases: REVIEWS_CASES,
};

export default spec;
