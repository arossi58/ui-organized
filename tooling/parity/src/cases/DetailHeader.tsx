import type { ComponentType } from "react";
import { DetailHeader as RDetailHeader } from "@ui-organized/react-blocks";
import DetailHeaderFixture from "../fixtures/DetailHeaderFixture.svelte";
import VueDetailHeaderFixture from "../fixtures/vue/DetailHeaderFixture.vue";
// The trail's chevron is a glyph, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { DETAIL_HEADER_CASES } from "../../browser/fixtures/blockDetailHeader.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The top of one entry's page. `slots` are `actions` and `media`; the
 * countdown renders its placeholder here, on the server: see
 * blockDetailHeader.ts.
 */
const spec: ParitySpec = {
  component: "DetailHeader",
  react: ({ slots, ...p }) => <RDetailHeader {...(p as any)} {...slotProps(slots)} />,
  svelte: DetailHeaderFixture as unknown as ComponentType<any>,
  vue: VueDetailHeaderFixture as unknown as ComponentType<any>,
  cases: DETAIL_HEADER_CASES,
};

export default spec;
