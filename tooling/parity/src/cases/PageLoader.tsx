import type { ComponentType } from "react";
import { PageLoader as RPageLoader } from "@ui-organized/react-blocks";
import PageLoaderFixture from "../fixtures/PageLoaderFixture.svelte";
import VuePageLoaderFixture from "../fixtures/vue/PageLoaderFixture.vue";
import { PAGE_LOADER_CASES } from "../../browser/fixtures/blockPageLoader.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * What a page shows while it loads. `slots` (`children`), and a delayed
 * loader's empty wrapper here on the server: see blockPageLoader.ts.
 */
const spec: ParitySpec = {
  component: "PageLoader",
  react: ({ slots, as, ...p }) => (
    <RPageLoader {...(p as any)} {...slotProps(slots)} render={hostElement(as)} />
  ),
  svelte: PageLoaderFixture as unknown as ComponentType<any>,
  vue: VuePageLoaderFixture as unknown as ComponentType<any>,
  cases: PAGE_LOADER_CASES,
};

export default spec;
