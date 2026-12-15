import type { ComponentType } from "react";
import { HeaderNav as RHeaderNav } from "@ui-organized/react-blocks";
import HeaderNavFixture from "../fixtures/HeaderNavFixture.svelte";
import VueHeaderNavFixture from "../fixtures/vue/HeaderNavFixture.vue";
// The links' icons are names, and the menu button's and the triggers' are
// glyphs, all drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { HEADER_NAV_CASES } from "../../browser/fixtures/blockInteractive.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The bar across the top of a page. `slots`: see blockMarketing.ts.
 *
 * The sheet is a portalled Sheet, which static rendering can say nothing true
 * about (see `ParitySpec.select`): Ark React renders it inline on the server,
 * Ark Svelte not at all, and Vue teleports it. So its backdrop and positioner
 * are dropped, as the Sheet spec drops them, and the bar is compared whole,
 * the menu button's `aria-expanded` and `data-state` included. The open sheet
 * is the browser scenarios' to compare.
 */
const spec: ParitySpec = {
  component: "HeaderNav",
  react: ({ as, slots, ...p }) => (
    <RHeaderNav {...(p as any)} {...slotProps(slots)} render={hostElement(as)} />
  ),
  svelte: HeaderNavFixture as unknown as ComponentType<any>,
  vue: VueHeaderNavFixture as unknown as ComponentType<any>,
  exclude:
    '[data-scope="dialog"][data-part="backdrop"], [data-scope="dialog"][data-part="positioner"]',
  cases: HEADER_NAV_CASES,
};

export default spec;
