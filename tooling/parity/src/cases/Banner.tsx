import type { ComponentType } from "react";
import { Banner as RBanner } from "@ui-organized/react-blocks";
import BannerFixture from "../fixtures/BannerFixture.svelte";
import VueBannerFixture from "../fixtures/vue/BannerFixture.vue";
// The icon is a name, resolved through the stub icon set; so is the dismiss glyph.
import "../fixtures/reactIcons.js";
import { BANNER_CASES } from "../../browser/fixtures/blockBanner.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A short announcement. No slots; the countdown renders its placeholder here,
 * on the server: see blockBanner.ts.
 */
const spec: ParitySpec = {
  component: "Banner",
  react: ({ slots, ...p }) => <RBanner {...(p as any)} {...slotProps(slots)} />,
  svelte: BannerFixture as unknown as ComponentType<any>,
  vue: VueBannerFixture as unknown as ComponentType<any>,
  cases: BANNER_CASES,
};

export default spec;
