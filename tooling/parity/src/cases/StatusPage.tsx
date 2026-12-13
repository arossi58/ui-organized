import type { ComponentType } from "react";
import { StatusPage as RStatusPage } from "@ui-organized/react-blocks";
import StatusPageFixture from "../fixtures/StatusPageFixture.svelte";
import VueStatusPageFixture from "../fixtures/vue/StatusPageFixture.vue";
// The icon is a name or the status's system glyph, both resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { STATUS_PAGE_CASES } from "../../browser/fixtures/blockStatusPage.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A page for one outcome. `slots` (`media`, `children`): see
 * blockStatusPage.ts. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "StatusPage",
  react: ({ slots, as, ...p }) => (
    <RStatusPage {...(p as any)} render={hostElement(as)} {...slotProps(slots)} />
  ),
  svelte: StatusPageFixture as unknown as ComponentType<any>,
  vue: VueStatusPageFixture as unknown as ComponentType<any>,
  cases: STATUS_PAGE_CASES,
};

export default spec;
