import type { ComponentType } from "react";
import { Footer as RFooter } from "@ui-organized/react-blocks";
import FooterFixture from "../fixtures/FooterFixture.svelte";
import VueFooterFixture from "../fixtures/vue/FooterFixture.vue";
import { FOOTER_CASES } from "../../browser/fixtures/blockMarketing.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** The foot of a page. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "Footer",
  react: ({ as, slots, ...p }) => (
    <RFooter {...(p as any)} {...slotProps(slots)} render={hostElement(as)} />
  ),
  svelte: FooterFixture as unknown as ComponentType<any>,
  vue: VueFooterFixture as unknown as ComponentType<any>,
  cases: FOOTER_CASES,
};

export default spec;
