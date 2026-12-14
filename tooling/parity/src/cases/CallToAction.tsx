import type { ComponentType } from "react";
import { CallToAction as RCallToAction } from "@ui-organized/react-blocks";
import CallToActionFixture from "../fixtures/CallToActionFixture.svelte";
import VueCallToActionFixture from "../fixtures/vue/CallToActionFixture.vue";
import { CALL_TO_ACTION_CASES } from "../../browser/fixtures/blockMarketing.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A band that asks for one thing. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "CallToAction",
  react: ({ slots, ...p }) => <RCallToAction {...(p as any)} {...slotProps(slots)} />,
  svelte: CallToActionFixture as unknown as ComponentType<any>,
  vue: VueCallToActionFixture as unknown as ComponentType<any>,
  cases: CALL_TO_ACTION_CASES,
};

export default spec;
